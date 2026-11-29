#!/usr/bin/env -S bun --no-env-file
// A factory job as a tender intake rule: one ticket per period, keyed by its first day, from the .md beside it.
import { basename } from "node:path";

const period = process.argv[2] ?? "";
const now = new Date();
const days = { day: 0, week: (now.getUTCDay() + 6) % 7 }[period];
if (days === undefined) throw new Error(`period ${period} is not day or week`);
const start = new Date(now.getTime() - days * 864e5).toISOString().slice(0, 10);
const [title = "", ...body] = (await Bun.file(import.meta.path.replace(/\.ts$/, ".md")).text()).split("\n");
console.log(
  JSON.stringify({
    key: `${basename(import.meta.path, ".ts")}:${start}`,
    title: `${title.replace(/^# /, "")} (${period} of ${start})`,
    body: body.join("\n").trim(),
    facts: { kind: "recurring" },
  }),
);
