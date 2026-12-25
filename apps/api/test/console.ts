import { test as base } from "@playwright/test";

interface ConsoleLines {
  log: string[];
  error: string[];
}

/** Collects what the API logs during a test, instead of printing it. */
export const test = base.extend<{ logged: ConsoleLines }>({
  logged: [
    // eslint-disable-next-line no-empty-pattern -- Playwright requires a destructured argument
    async ({}, use) => {
      const { log, error } = console;
      const lines: ConsoleLines = { log: [], error: [] };
      console.log = (line: unknown) => void lines.log.push(String(line));
      console.error = (line: unknown) => void lines.error.push(String(line));
      await use(lines);
      Object.assign(console, { log, error });
    },
    { auto: true },
  ],
});
