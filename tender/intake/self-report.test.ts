import { describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { collect, recheck } from "./self-report";

const SCRIPT = join(import.meta.dir, "self-report.ts");
const TENDER = process.env.TENDER_DIR ?? join(process.env.HOME ?? "", "Work/tender");
const PROTOCOL = join(TENDER, "src/intake-protocol.ts");
const KEY = /^[A-Za-z0-9.:\/-]{1,128}$/;
const NOW = Date.parse("2026-12-19T12:00:00.000Z");
const CODES = {
  "run_file.invalid": { title: "A run file tender wrote did not read back", hint: "Hint A." },
  "other_code.x": { title: "Other", hint: "Hint B." },
};

const hoursAgo = (h: number, now = NOW) => new Date(now - h * 3_600_000).toISOString();
const occ = (at: string, attempt_id: number | null, extra: Partial<Record<string, string>> = {}) => ({ code: "run_file.invalid", data: { file: "parked" }, at, repo: "nejcm/tender", ticket: attempt_id === null ? "-" : "T-1", attempt_id, host: "box", ...extra });
const snap = (occurrences: ReturnType<typeof occ>[]) => ({ since: hoursAgo(90 * 24), codes: CODES, occurrences });

function run(args: string[], s: object, env: Record<string, string> = {}) {
  const file = join(mkdtempSync(join(tmpdir(), "self-report-")), "warnings.json");
  writeFileSync(file, JSON.stringify(s));
  const r = Bun.spawnSync([SCRIPT, ...args], { env: { PATH: process.env.PATH!, TENDER_WARNINGS: file, ...env } });
  return { code: r.exitCode, out: r.stdout.toString(), err: r.stderr.toString() };
}

describe("collect", () => {
  test("files a code at the threshold, not below", () => {
    expect(collect(snap([occ(hoursAgo(1), 1), occ(hoursAgo(2), 2)]), NOW, 7, 3, false)).toEqual([]);
    const [f] = collect(snap([occ(hoursAgo(1), 1), occ(hoursAgo(2), 2), occ(hoursAgo(3), 3)]), NOW, 7, 3, false);
    expect(f).toEqual({ key: "run-file.invalid", title: "tender: A run file tender wrote did not read back", body: "Hint A.\n\nSeen in 3 runs between 2026-12-19 and 2026-12-19." });
  });

  test("counts distinct attempts, and unbound rows by host and UTC hour", () => {
    const same = [occ(hoursAgo(1), 7), occ(hoursAgo(2), 7), occ("2026-12-18T10:05:00.000Z", null), occ("2026-12-18T10:55:00.000Z", null)];
    expect(collect(snap(same), NOW, 7, 3, false)).toEqual([]);
    const spread = [...same, occ("2026-12-18T10:30:00.000Z", null, { host: "laptop" })];
    expect(collect(snap(spread), NOW, 7, 3, false)[0]!.body).toContain("Seen in 3 runs between 2026-12-18 and 2026-12-19.");
  });

  test("includes an occurrence exactly at the window edge, not one just before", () => {
    const edge = new Date(NOW - 7 * 86_400_000).toISOString();
    const two = [occ(hoursAgo(1), 1), occ(hoursAgo(2), 2)];
    expect(collect(snap([...two, occ(edge, 3)]), NOW, 7, 3, false)).toHaveLength(1);
    expect(collect(snap([...two, occ(new Date(Date.parse(edge) - 1).toISOString(), 3)]), NOW, 7, 3, false)).toEqual([]);
    expect(collect(snap([...two, occ(hoursAgo(24 * 10), 3)]), NOW, 14, 3, false)).toHaveLength(1);
  });

  test("orders by score, highest first", () => {
    const other = (at: string, id: number) => ({ ...occ(at, id), code: "other_code.x" });
    const s = snap([occ(hoursAgo(1), 1), occ(hoursAgo(2), 2), occ(hoursAgo(3), 3), other(hoursAgo(1), 4), other(hoursAgo(2), 5), other(hoursAgo(3), 6), other(hoursAgo(4), 8)]);
    expect(collect(s, NOW, 7, 3, false).map((f) => f.key)).toEqual(["other-code.x", "run-file.invalid"]);
  });

  test("leaves repos and tickets out unless --detail", () => {
    const s = snap([occ(hoursAgo(1), 1, { ref: "github:nejcm/tender#7" }), occ(hoursAgo(2), 2, { repo: "nejcm/agents", ticket: "T-9" }), occ(hoursAgo(3), null)]);
    const plain = collect(s, NOW, 7, 3, false)[0]!.body;
    expect(plain).not.toContain("nejcm/");
    expect(plain).not.toContain("T-");
    expect(collect(s, NOW, 7, 3, true)[0]!.body).toEndWith("\n\nRepos: nejcm/agents, nejcm/tender\nTickets: nejcm/agents T-9, nejcm/tender T-1 (github:nejcm/tender#7)");
  });

  test("every key fits tender's key grammar", () => {
    const codes = { ...CODES, "weird code_with@chars!": { title: "W", hint: "H" } };
    const s = { codes, occurrences: Object.keys(codes).flatMap((code) => [1, 2, 3].map((id) => ({ ...occ(hoursAgo(id), id), code }))) };
    const keys = collect(s, NOW, 7, 3, false).map((f) => f.key);
    expect(keys).toHaveLength(3);
    for (const k of keys) expect(k).toMatch(KEY);
  });
});

describe("recheck", () => {
  const done = "2026-12-18T00:00:00.000Z";
  const before = [occ("2026-12-17T20:00:00.000Z", 1), occ("2026-12-17T21:00:00.000Z", 2), occ("2026-12-17T22:00:00.000Z", 3)];

  test("is gone when the occurrences after Done stay under the threshold", () => {
    expect(recheck(snap([...before, occ("2026-12-18T05:00:00.000Z", 4), occ(done, 5)]), "run-file.invalid", done, 3)).toEqual({ state: "gone" });
  });

  test("is still when the occurrences after Done reach the threshold", () => {
    const after = [4, 5, 6].map((id) => occ(`2026-12-18T0${id}:00:00.000Z`, id));
    expect(recheck(snap([...before, ...after]), "run-file.invalid", done, 3)).toEqual({ state: "still", detail: `Seen in 3 runs since ${done}.` });
  });

  test("is gone for a key whose code left the registry", () => {
    expect(recheck(snap(before), "gone-code.x", done, 3).state).toBe("gone");
  });
});

describe("script", () => {
  const three = snap([1, 2, 3].map((id) => occ(hoursAgo(id, Date.now()), id)));

  test("prints findings and recheck answers as JSON lines", () => {
    const c = run([], three);
    expect(c.code).toBe(0);
    expect(c.out.trim().split("\n").map((l) => JSON.parse(l).key)).toEqual(["run-file.invalid"]);
    const r = run(["--threshold", "2", "--recheck", "run-file.invalid"], three, { TENDER_DONE_AT: hoursAgo(48, Date.now()) });
    expect(JSON.parse(r.out).state).toBe("still");
  });

  test("fails on a bad argument, a missing snapshot or a recheck without TENDER_DONE_AT", () => {
    expect(run(["--days", "0"], three).code).toBe(1);
    expect(run(["--bogus"], three).code).toBe(1);
    expect(run(["--recheck", "run-file.invalid"], three).code).toBe(1);
    expect(Bun.spawnSync([SCRIPT], { env: { PATH: process.env.PATH! } }).exitCode).toBe(1);
  });

  test.skipIf(!existsSync(PROTOCOL))("output passes tender's own collect and recheck parsers", async () => {
    const { parseCollect, parseRecheck } = await import(PROTOCOL);
    const s = { ...three, codes: { ...three.codes, "a_b c": { title: "T", hint: "H" } }, occurrences: [...three.occurrences, ...three.occurrences.map((o) => ({ ...o, code: "a_b c" }))] };
    expect(parseCollect(run(["--detail"], s).out)).toHaveLength(2);
    expect(parseRecheck(run(["--recheck", "a-b-c"], s, { TENDER_DONE_AT: hoursAgo(48, Date.now()) }).out).state).toBe("still");
  });
});
