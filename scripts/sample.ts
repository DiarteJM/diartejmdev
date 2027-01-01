import { spawnSync } from "node:child_process";

// Runs Next.js with made-up case studies instead of the real ones.
//   node scripts/sample.ts dev
//   node scripts/sample.ts build
const { status } = spawnSync(
  process.execPath,
  ["node_modules/next/dist/bin/next", ...process.argv.slice(2)],
  {
    stdio: "inherit",
    env: { ...process.env, CASE_STUDIES_DIR: "e2e/sample-case-studies" },
  },
);
process.exitCode = status ?? 1;
