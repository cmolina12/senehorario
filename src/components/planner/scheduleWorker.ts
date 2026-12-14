// Sends schedule generation to a Web Worker. Only the newest request
// matters: a busy worker is replaced instead of making the new request wait.
// Without workers (or if one fails to start), generation runs on the page
// with a shorter budget.

import { runScheduleJob, type ScheduleJob, type ScheduleJobResult } from "@/lib/schedule-job";

/** How long the worker searches for better options before showing what it found. */
export const WORKER_BUDGET_MS = 1200;
/** On the page the search blocks input, so it gets less time. */
const PAGE_BUDGET_MS = 250;

let worker: Worker | null = null;
let busy: { id: number; resolve: (r: ScheduleJobResult | null) => void } | null = null;
let nextId = 0;
let workersFailed = false;

function startWorker(): Worker | null {
  if (workersFailed || typeof Worker === "undefined") return null;
  try {
    const w = new Worker(new URL("../../lib/schedule.worker.ts", import.meta.url), { type: "module" });
    w.onmessage = (event: MessageEvent<{ id: number; result: ScheduleJobResult }>) => {
      if (busy?.id !== event.data.id) return;
      const { resolve } = busy;
      busy = null;
      resolve(event.data.result);
    };
    w.onerror = () => {
      workersFailed = true;
      w.terminate();
      if (worker === w) worker = null;
      const pending = busy;
      busy = null;
      pending?.resolve(null);
    };
    return w;
  } catch {
    workersFailed = true;
    return null;
  }
}

/**
 * Generates the options for `job`. Resolves with null when a newer request
 * replaced this one.
 */
export function requestSchedules(job: Omit<ScheduleJob, "budgetMs">): Promise<ScheduleJobResult | null> {
  if (busy) {
    // Still searching for an older selection: drop that work.
    busy.resolve(null);
    busy = null;
    worker?.terminate();
    worker = null;
  }
  worker ??= startWorker();
  if (!worker) return Promise.resolve(runScheduleJob({ ...job, budgetMs: PAGE_BUDGET_MS }));

  const id = ++nextId;
  const w = worker;
  return new Promise<ScheduleJobResult | null>((resolve) => {
    // A worker that fails to load reports it through onerror; fall back to the page then.
    busy = {
      id,
      resolve: (result) => resolve(result ?? (workersFailed ? runScheduleJob({ ...job, budgetMs: PAGE_BUDGET_MS }) : null)),
    };
    w.postMessage({ id, ...job, budgetMs: WORKER_BUDGET_MS });
  });
}
