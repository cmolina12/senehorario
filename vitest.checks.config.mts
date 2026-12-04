import { defineConfig, mergeConfig } from "vitest/config";
import base from "./vitest.config.mts";

// Live checks against the real catalog and site. The catalog takes a few
// seconds per request and sometimes times out, so allow time and retries.
export default mergeConfig(
  base,
  defineConfig({
    test: { include: ["checks/**/*.check.ts"], testTimeout: 90_000, retry: 2 },
  }),
);
