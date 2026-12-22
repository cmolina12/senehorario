// Finds the best schedule options for a sort order, instead of the first ones
// a plain backtracking search reaches. With every section of a few big
// courses there are hundreds of thousands of valid options, and the first
// 2,000 all share the first course's first section.
//
// - Every pair of candidate sections is checked for a clash once, up front,
//   and stored as bitsets, so the search only ANDs bits.
// - Forward checking: after placing a section, every later course must still
//   have a compatible section, or the branch is dropped.
// - Branch and bound: the `limit` best options so far are kept in a heap, and
//   a branch is dropped when even its best possible completion
//   (`primaryKeyBound`) sorts after the worst one kept.
// - Courses with fewer candidates go first, and each course tries its
//   cheapest sections first, so good options turn up early.
// - A time (or step) budget stops the search; what's kept is then the best
//   found so far, and `complete` is false.

import {
  compareStats,
  isEarly,
  isLate,
  primaryKey,
  primaryKeyBound,
  regularMeetings,
  scheduleStats,
  type PartialStats,
  type ScheduleStats,
  type SortMode,
} from "./preferences";
import { MAX_SCHEDULES, sectionsConflict } from "./scheduler";
import { hasNoTime, type Section } from "./types";

export interface SearchOptions<T extends Section> {
  mode: SortMode;
  /** How many options to keep. */
  limit?: number;
  /** Pairs that can't go together for another reason (a companion of another main section). */
  incompatible?: (a: T, b: T) => boolean;
  /** Stop after this many milliseconds. */
  budgetMs?: number;
  /** Stop after placing this many sections (for tests: deterministic, unlike time). */
  maxSteps?: number;
  now?: () => number;
}

export interface SearchResult<T> {
  /** The best options found, one section per slot in the candidates' order, best first. */
  schedules: T[][];
  /** The search ran to the end, so these are the best options there are. */
  complete: boolean;
  /** Valid options beyond the ones kept exist, or may exist. */
  more: boolean;
  /** Sections placed, for benchmarks. */
  steps: number;
}

interface Kept<T> {
  schedule: T[];
  stats: ScheduleStats;
  key: number;
  seq: number;
}

const WEEKS_OF: Record<string, number[]> = { "8A": [0], "8B": [1] };

export function findBestSchedules<T extends Section>(candidates: T[][], options: SearchOptions<T>): SearchResult<T> {
  const { mode, limit = MAX_SCHEDULES, incompatible = () => false, budgetMs = Infinity, maxSteps = Infinity } = options;
  const now = options.now ?? (() => performance.now());
  const deadline = now() + budgetMs;
  const n = candidates.length;
  if (n === 0 || candidates.some((c) => c.length === 0)) return { schedules: [], complete: true, more: false, steps: 0 };

  // Courses where no section has a known time can't make one option worse than another.
  const alwaysUnknown = candidates.filter((list) => list.every(hasNoTime)).length;

  // Search order: fewest candidates first; within a course, cheapest section first.
  const order = candidates.map((_, i) => i).sort((a, b) => candidates[a].length - candidates[b].length || a - b);
  const info = candidates.map((list) =>
    list.map((section) => {
      const meetings = regularMeetings(section);
      return { section, meetings, weeks: WEEKS_OF[section.ptrm] ?? [0, 1] };
    }),
  );
  const slots = order.map((i) => {
    const list = info[i].map((x, j) => ({ ...x, j }));
    const alone = (x: (typeof list)[number]) => primaryKeyBound(mode, partialOf([x]));
    const cost = new Map(list.map((x) => [x, alone(x)]));
    return list.sort((a, b) => cost.get(a)! - cost.get(b)! || a.j - b.j);
  });

  // compat[d][j][k]: bitset of the sections of slot k (k > d) that go with section j of slot d.
  const words = slots.map((list) => Math.ceil(list.length / 32));
  const compat: Uint32Array[][][] = [];
  let pairs = 0;
  for (const [d, list] of slots.entries()) {
    compat[d] = [];
    for (const [j, a] of list.entries()) {
      compat[d][j] = [];
      for (let k = d + 1; k < n; k++) {
        const bits = new Uint32Array(words[k]);
        for (let i = 0; i < slots[k].length; i++) {
          if ((pairs++ & 1023) === 0 && now() >= deadline) {
            return { schedules: [], complete: false, more: true, steps: 0 };
          }
          const b = slots[k][i];
          if (!sectionsConflict(a.section, b.section) && !incompatible(a.section, b.section)) bits[i >>> 5] |= 1 << (i & 31);
        }
        compat[d][j][k] = bits;
      }
    }
  }

  // allowed[d][k]: sections of slot k still possible after placing slots 0..d-1.
  const allowed = slots.map(() => slots.map((_, k) => new Uint32Array(words[k])));
  slots.forEach((list, k) => {
    for (let i = 0; i < list.length; i++) allowed[0][k][i >>> 5] |= 1 << (i & 31);
  });

  // Partial stats per depth, so going back up is free.
  const partial: PartialStats[] = slots.map(() => emptyPartial());
  partial.push(emptyPartial());
  const chosen: (typeof slots)[number][number][] = [];

  const kept: Kept<T>[] = []; // max-heap: the worst kept option on top
  let seq = 0;
  let steps = 0;
  let stopped = false;
  let more = false;
  const cmp = compareStats(mode);
  const worse = (a: Kept<T>, b: Kept<T>) => cmp(a.stats, b.stats) > 0 || (cmp(a.stats, b.stats) === 0 && a.seq > b.seq);

  const keep = () => {
    const schedule = new Array<T>(n);
    chosen.forEach((x, d) => (schedule[order[d]] = x.section));
    const stats = scheduleStats(schedule);
    const item = { schedule, stats, key: primaryKey(mode, { ...stats, unknownTimes: stats.unknownTimes - alwaysUnknown }), seq: seq++ };
    if (kept.length < limit) {
      heapPush(kept, item, worse);
    } else {
      more = true;
      if (worse(kept[0], item)) heapReplaceTop(kept, item, worse);
    }
  };

  const search = (d: number) => {
    if (d === n) {
      keep();
      return;
    }
    const mine = allowed[d][d];
    for (let i = 0; i < slots[d].length; i++) {
      if (stopped) return;
      if (!(mine[i >>> 5] & (1 << (i & 31)))) continue;
      const x = slots[d][i];
      if (++steps >= maxSteps || (((steps - 1) & 1023) === 0 && now() >= deadline)) {
        stopped = true;
        return;
      }
      extend(partial[d], x, partial[d + 1]);
      if (kept.length >= limit && primaryKeyBound(mode, partial[d + 1]) > kept[0].key) {
        more = true;
        continue;
      }
      // Forward check: every later slot keeps at least one possible section.
      let dead = false;
      for (let k = d + 1; k < n && !dead; k++) {
        const into = allowed[d + 1][k];
        const from = allowed[d][k];
        const bits = compat[d][i][k];
        let any = 0;
        for (let w = 0; w < into.length; w++) any |= into[w] = from[w] & bits[w];
        dead = any === 0;
      }
      if (dead) continue;
      chosen.push(x);
      search(d + 1);
      chosen.pop();
    }
  };
  search(0);

  const schedules = kept.sort((a, b) => cmp(a.stats, b.stats) || a.seq - b.seq).map((k) => k.schedule);
  return { schedules, complete: !stopped, more: more || stopped, steps };
}

function emptyPartial(): PartialStats {
  const week = () => [new Int16Array(7), new Int16Array(7)] as [Int16Array, Int16Array];
  return {
    dayMeetings: week(),
    earlyMeetings: week(),
    lateMeetings: week(),
    earliestStart: Infinity,
    latestEnd: -Infinity,
    minSeats: Infinity,
  };
}

type SlotSection = { section: Section; meetings: { day: number; start: number; end: number }[]; weeks: number[] };

/** `into` = `from` plus one section. */
function extend(from: PartialStats, x: SlotSection, into: PartialStats) {
  for (let w = 0; w < 2; w++) {
    into.dayMeetings[w].set(from.dayMeetings[w]);
    into.earlyMeetings[w].set(from.earlyMeetings[w]);
    into.lateMeetings[w].set(from.lateMeetings[w]);
  }
  into.earliestStart = from.earliestStart;
  into.latestEnd = from.latestEnd;
  into.minSeats = Math.min(from.minSeats, x.section.availableSeats);
  for (const m of x.meetings) {
    for (const w of x.weeks) {
      into.dayMeetings[w][m.day]++;
      if (isEarly(m.start)) into.earlyMeetings[w][m.day]++;
      if (isLate(m.end)) into.lateMeetings[w][m.day]++;
    }
    into.earliestStart = Math.min(into.earliestStart, m.start);
    into.latestEnd = Math.max(into.latestEnd, m.end);
  }
}

function partialOf(sections: SlotSection[]): PartialStats {
  let p = emptyPartial();
  for (const x of sections) {
    const next = emptyPartial();
    extend(p, x, next);
    p = next;
  }
  return p;
}

function heapPush<T>(heap: T[], item: T, worse: (a: T, b: T) => boolean) {
  heap.push(item);
  let i = heap.length - 1;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (!worse(heap[i], heap[parent])) break;
    [heap[i], heap[parent]] = [heap[parent], heap[i]];
    i = parent;
  }
}

function heapReplaceTop<T>(heap: T[], item: T, worse: (a: T, b: T) => boolean) {
  heap[0] = item;
  let i = 0;
  for (;;) {
    const l = 2 * i + 1;
    const r = l + 1;
    let top = i;
    if (l < heap.length && worse(heap[l], heap[top])) top = l;
    if (r < heap.length && worse(heap[r], heap[top])) top = r;
    if (top === i) break;
    [heap[i], heap[top]] = [heap[top], heap[i]];
    i = top;
  }
}
