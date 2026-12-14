// Runs schedule generation off the main thread, so the page stays responsive
// while the search uses its time budget.

import { runScheduleJob, type ScheduleJob } from "./schedule-job";

self.onmessage = (event: MessageEvent<ScheduleJob & { id: number }>) => {
  const { id, ...job } = event.data;
  self.postMessage({ id, result: runScheduleJob(job) });
};
