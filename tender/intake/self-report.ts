#!/usr/bin/env -S bun --no-env-file
import { readFileSync } from "node:fs";

type Occurrence = { code: string; at: string; repo: string; ticket: string; attempt_id: number | null; host: string; ref?: string };
type Snapshot = { codes: Record<string, { title: string; hint: string }>; occurrences: Occurrence[] };

const DAY = 86_400_000;

export const keyOf = (code: string) => code.replace(/[^A-Za-z0-9.:\/-]/g, "-");

export const score = (occurrences: Occurrence[]) => new Set(occurrences.map((o) => (o.attempt_id === null ? `${o.host} ${o.at.slice(0, 13)}` : `a${o.attempt_id}`))).size;

const byCode = (occurrences: Occurrence[]) => Map.groupBy(occurrences, (o) => o.code);

function detailOf(seen: Occurrence[]) {
  const repos = [...new Set(seen.map((o) => o.repo))].sort();
  const tickets = [...new Set(seen.filter((o) => o.ticket !== "-").map((o) => `${o.repo} ${o.ticket}${o.ref ? ` (${o.ref})` : ""}`))].sort();
  return `\n\nRepos: ${repos.join(", ")}${tickets.length ? `\nTickets: ${tickets.join(", ")}` : ""}`;
}

export function collect(snap: Snapshot, now: number, days: number, threshold: number, detail: boolean) {
  const since = new Date(now - days * DAY).toISOString();
  const found = [...byCode(snap.occurrences.filter((o) => o.at >= since && Object.hasOwn(snap.codes, o.code)))]
    .map(([code, seen]) => ({ code, seen, n: score(seen) }))
    .filter((f) => f.n >= threshold)
    .sort((a, b) => b.n - a.n || a.code.localeCompare(b.code));
  return found.map(({ code, seen, n }) => {
    const dates = seen.map((o) => o.at.slice(0, 10)).sort();
    const { title, hint } = snap.codes[code]!;
    return { key: keyOf(code), title: `tender: ${title}`, body: `${hint}\n\nSeen in ${n} runs between ${dates[0]} and ${dates.at(-1)}.${detail ? detailOf(seen) : ""}` };
  });
}

export function recheck(snap: Snapshot, key: string, doneAt: string, threshold: number) {
  const code = Object.keys(snap.codes).find((c) => keyOf(c) === key);
  if (!code) return { state: "gone", detail: "The code is no longer in tender's warning registry." };
  const n = score(snap.occurrences.filter((o) => o.code === code && o.at > doneAt));
  return n >= threshold ? { state: "still", detail: `Seen in ${n} runs since ${doneAt}.` } : { state: "gone" };
}

function count(args: string[], i: number) {
  const n = Number(args[i + 1]);
  if (!Number.isInteger(n) || n < 1) throw new Error(`${args[i]} takes a positive integer`);
  return n;
}

function main(args: string[]) {
  let days = 7;
  let threshold = 3;
  let detail = false;
  let key: string | undefined;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--days") days = count(args, i++);
    else if (a === "--threshold") threshold = count(args, i++);
    else if (a === "--detail") detail = true;
    else if (a === "--recheck" && args[i + 1]) key = args[++i];
    else throw new Error(`unknown argument ${a}`);
  }
  const file = process.env.TENDER_WARNINGS;
  if (!file) throw new Error("TENDER_WARNINGS is not set; the rule needs inputs: [warnings]");
  const snap = JSON.parse(readFileSync(file, "utf8")) as Snapshot;
  if (key === undefined) return collect(snap, Date.now(), days, threshold, detail).map((f) => JSON.stringify(f));
  const doneAt = process.env.TENDER_DONE_AT;
  if (!doneAt || Number.isNaN(Date.parse(doneAt))) throw new Error("--recheck needs TENDER_DONE_AT");
  return [JSON.stringify(recheck(snap, key, new Date(doneAt).toISOString(), threshold))];
}

if (import.meta.main) {
  try {
    for (const line of main(process.argv.slice(2))) console.log(line);
  } catch (e) {
    console.error(`self-report: ${(e as Error).message}`);
    process.exit(1);
  }
}
