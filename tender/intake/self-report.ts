#!/usr/bin/env -S bun --no-env-file
import { readFileSync } from "node:fs";

type Occurrence = { code: string; data: Record<string, string>; at: string; repo: string; ticket: string; attempt_id: number | null; host: string; ref?: string };
type Snapshot = { since: string; truncated?: true; codes: Record<string, { title: string; hint: string }>; occurrences: Occurrence[] };

const DAY = 86_400_000;
// tender cuts a filed body at 4,000 chars with its own header and marker, so detail stays well inside.
const DETAIL_ROOM = { Repos: 500, Tickets: 2000 };

const props = (o: Pick<Occurrence, "data">) => Object.entries(o.data).map(([k, v]) => `${k}:${v}`);

export const keyOf = (o: Pick<Occurrence, "code" | "data">) => [o.code, ...props(o)].join("/").replace(/[^A-Za-z0-9.:\/-]/g, "-");

export const score = (occurrences: Occurrence[]) => new Set(occurrences.map((o) => (o.attempt_id === null ? `${o.host} ${o.at.slice(0, 13)}` : `a${o.attempt_id}`))).size;

const isObject = (v: unknown): v is Record<string, any> => !!v && typeof v === "object" && !Array.isArray(v);
const isIso = (v: unknown) => typeof v === "string" && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString() === v;

function invalid(field: string, want: string): never {
  throw new Error(`TENDER_WARNINGS ${field}: ${want}`);
}

export function checkSnapshot(v: unknown): Snapshot {
  if (!isObject(v)) invalid("snapshot", "not a JSON object");
  if (!isIso(v.since)) invalid("since", "not a UTC ISO time");
  if (v.truncated !== undefined && v.truncated !== true) invalid("truncated", "true when present");
  if (!isObject(v.codes)) invalid("codes", "not an object");
  Object.values(v.codes).forEach((c, i) => {
    if (!isObject(c) || typeof c.title !== "string" || !c.title.trim() || typeof c.hint !== "string") invalid(`codes entry ${i}`, "needs a title and hint string");
  });
  if (!Array.isArray(v.occurrences)) invalid("occurrences", "not an array");
  v.occurrences.forEach((o: unknown, i: number) => {
    const at = `occurrences[${i}]`;
    if (!isObject(o)) invalid(at, "not an object");
    if (typeof o.code !== "string" || !Object.hasOwn(v.codes, o.code)) invalid(`${at}.code`, "not a code in codes");
    if (!isObject(o.data) || Object.values(o.data).some((x) => typeof x !== "string")) invalid(`${at}.data`, "not an object of strings");
    if (!isIso(o.at)) invalid(`${at}.at`, "not a UTC ISO time");
    if (o.attempt_id !== null && !Number.isSafeInteger(o.attempt_id)) invalid(`${at}.attempt_id`, "not an integer or null");
    for (const k of ["host", "repo", "ticket"]) if (typeof o[k] !== "string" || !o[k]) invalid(`${at}.${k}`, "not a non-empty string");
    if (o.ref !== undefined && typeof o.ref !== "string") invalid(`${at}.ref`, "not a string");
  });
  return v as Snapshot;
}

const oldestKept = (snap: Snapshot) => (snap.truncated ? snap.occurrences.map((o) => o.at).sort()[0] : undefined);

function listed(label: keyof typeof DETAIL_ROOM, items: string[]) {
  const shown: string[] = [];
  let used = 0;
  for (const item of items) {
    if (used + item.length + 2 > DETAIL_ROOM[label]) break;
    shown.push(item);
    used += item.length + 2;
  }
  const rest = items.length - shown.length;
  return `${label}: ${[...shown, ...(rest ? [`and ${rest} more`] : [])].join(", ")}`;
}

function detailOf(seen: Occurrence[]) {
  const repos = [...new Set(seen.map((o) => o.repo))].sort();
  const tickets = [...new Set(seen.filter((o) => o.ticket !== "-").map((o) => `${o.repo} ${o.ticket}${o.ref ? ` (${o.ref})` : ""}`))].sort();
  return `\n\n${listed("Repos", repos)}${tickets.length ? `\n${listed("Tickets", tickets)}` : ""}`;
}

export function collect(snap: Snapshot, now: number, days: number, threshold: number, detail: boolean) {
  const since = new Date(now - days * DAY).toISOString();
  if (since < snap.since) throw new Error(`--days ${days} reaches before the snapshot's start ${snap.since}`);
  const cut = oldestKept(snap);
  if (cut !== undefined && since <= cut) throw new Error(`the snapshot was truncated and holds warnings only after ${cut}, not the last ${days} days: lower --days`);
  const found = [...Map.groupBy(snap.occurrences.filter((o) => o.at >= since), keyOf)]
    .map(([key, seen]) => ({ key, seen, n: score(seen) }))
    .filter((f) => f.n >= threshold)
    .sort((a, b) => b.n - a.n || a.key.localeCompare(b.key));
  return found.map(({ key, seen, n }) => {
    const { code } = seen[0]!;
    const cause = props(seen[0]!).join(", ");
    const dates = seen.map((o) => o.at.slice(0, 10)).sort();
    const { title, hint } = snap.codes[code]!;
    return { key, title: `tender: ${title}${cause && ` (${cause})`}`, body: `${hint}\n\nSeen in ${n} runs between ${dates[0]} and ${dates.at(-1)}.${detail ? detailOf(seen) : ""}` , facts: { code, runs: n } };
  });
}

export function recheck(snap: Snapshot, key: string, doneAt: string, threshold: number) {
  const known = Object.keys(snap.codes).map((code) => keyOf({ code, data: {} }));
  if (!known.some((k) => key === k || key.startsWith(`${k}/`))) return { state: "gone", detail: "The code is no longer in tender's warning registry." };
  const n = score(snap.occurrences.filter((o) => keyOf(o) === key && o.at > doneAt));
  const cut = oldestKept(snap);
  const complete = doneAt >= snap.since && (cut === undefined || doneAt >= cut);
  if (n >= threshold) return { state: "still", detail: `Seen in ${complete ? "" : "at least "}${n} runs since ${doneAt}.` };
  if (!complete) throw new Error(`the snapshot holds warnings only after ${cut ?? snap.since}, not since Done at ${doneAt}; cannot tell gone from missing rows`);
  return { state: "gone" };
}

function count(args: string[], i: number) {
  const v = args[i + 1] ?? "";
  if (!/^[1-9]\d{0,5}$/.test(v)) throw new Error(`${args[i]} takes a positive integer`);
  return Number(v);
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
  const snap = checkSnapshot(JSON.parse(readFileSync(file, "utf8")));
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
