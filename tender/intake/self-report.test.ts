import { afterAll, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkSnapshot, collect, recheck } from "./self-report";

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
const snap = (occurrences: ReturnType<typeof occ>[]) => ({ since: hoursAgo(90 * 24), codes: structuredClone(CODES), occurrences });

const DIR = mkdtempSync(join(tmpdir(), "self-report-"));
afterAll(() => rmSync(DIR, { recursive: true, force: true }));
let runs = 0;

function run(args: string[], s: object, env: Record<string, string> = {}) {
  const file = join(DIR, `warnings-${runs++}.json`);
  writeFileSync(file, JSON.stringify(s));
  const r = Bun.spawnSync([SCRIPT, ...args], { env: { PATH: process.env.PATH!, TENDER_WARNINGS: file, ...env } });
  return { code: r.exitCode, out: r.stdout.toString(), err: r.stderr.toString() };
}

describe("collect", () => {
  test("files a code at the threshold, not below", () => {
    expect(collect(snap([occ(hoursAgo(1), 1), occ(hoursAgo(2), 2)]), NOW, 7, 3, false)).toEqual([]);
    const [f] = collect(snap([occ(hoursAgo(1), 1), occ(hoursAgo(2), 2), occ(hoursAgo(3), 3)]), NOW, 7, 3, false);
    expect(f).toEqual({ key: "run-file.invalid/file:parked", title: "tender: A run file tender wrote did not read back (file:parked)", body: "Hint A.\n\nSeen in 3 runs between 2026-12-19 and 2026-12-19.", facts: { code: "run_file.invalid", runs: 3 } });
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

  test("files each cause of one code apart, and a code without data under the code", () => {
    const s = snap([occ(hoursAgo(1), 1), { ...occ(hoursAgo(2), 2), data: { file: "type" } }, { ...occ(hoursAgo(3), 3), code: "other_code.x", data: {} as { file: string } }]);
    expect(collect(s, NOW, 7, 1, false).map((f) => [f.key, f.title])).toEqual([
      ["other-code.x", "tender: Other"],
      ["run-file.invalid/file:parked", "tender: A run file tender wrote did not read back (file:parked)"],
      ["run-file.invalid/file:type", "tender: A run file tender wrote did not read back (file:type)"],
    ]);
    expect(collect(s, NOW, 7, 2, false)).toEqual([]);
  });

  test("orders by score, highest first", () => {
    const other = (at: string, id: number) => ({ ...occ(at, id), code: "other_code.x" });
    const s = snap([occ(hoursAgo(1), 1), occ(hoursAgo(2), 2), occ(hoursAgo(3), 3), other(hoursAgo(1), 4), other(hoursAgo(2), 5), other(hoursAgo(3), 6), other(hoursAgo(4), 8)]);
    expect(collect(s, NOW, 7, 3, false).map((f) => f.key)).toEqual(["other-code.x/file:parked", "run-file.invalid/file:parked"]);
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
    const s = { since: hoursAgo(90 * 24), codes, occurrences: Object.keys(codes).flatMap((code) => [1, 2, 3].map((id) => ({ ...occ(hoursAgo(id), id), code }))) };
    const keys = collect(s, NOW, 7, 3, false).map((f) => f.key);
    expect(keys).toHaveLength(3);
    for (const k of keys) expect(k).toMatch(KEY);
  });

  test("refuses a window the snapshot does not cover", () => {
    expect(() => collect(snap([]), NOW, 91, 3, false)).toThrow("--days 91 reaches before the snapshot's start");
    expect(collect(snap([]), NOW, 90, 3, false)).toEqual([]);
  });

  test("refuses a truncated snapshot whose oldest row is inside the window, uses one cut only before it", () => {
    const three = [1, 2, 3].map((id) => occ(hoursAgo(id), id));
    expect(() => collect({ ...snap([...three, occ(hoursAgo(24 * 6), 4)]), truncated: true }, NOW, 7, 3, false)).toThrow("lower --days");
    expect(() => collect({ ...snap([...three, occ(new Date(NOW - 7 * 86_400_000).toISOString(), 4)]), truncated: true }, NOW, 7, 3, false)).toThrow("lower --days");
    expect(collect({ ...snap([...three, occ(hoursAgo(24 * 8), 4)]), truncated: true }, NOW, 7, 3, false)[0]!.body).toContain("Seen in 3 runs");
  });

  test("keeps --detail complete entries under tender's limits, summary first", () => {
    const repo = `organization/${"x".repeat(50)}`;
    const occurrences = Array.from({ length: 10_000 }, (_, i) => occ(new Date(NOW - i * 60_000).toISOString(), i + 1, { repo, ticket: `T-${i + 1}`, ref: `github:${repo}#${i + 1}` }));
    const [f] = collect(snap(occurrences), NOW, 7, 3, true);
    expect(f!.body).toStartWith("Hint A.\n\nSeen in 10000 runs between 2026-12-12 and 2026-12-19.\n\nRepos: organization/");
    expect(f!.body).toMatch(/\nTickets: (organization\/x+ T-\d+ \(github:organization\/x+#\d+\), )+and \d+ more$/);
    expect(f!.body.length).toBeLessThan(3000);
    expect(Buffer.byteLength(JSON.stringify(f))).toBeLessThan(1024 * 1024);
  });
});

describe("snapshot", () => {
  const good = () => snap([occ(hoursAgo(1), 1), occ(hoursAgo(2), null)]);
  const broken: [string, (s: any) => void][] = [
    ["occurrences[1].at", (s) => delete s.occurrences[1].at],
    ["occurrences[1].at", (s) => (s.occurrences[1].at = "secret/abc")],
    ["occurrences[0].attempt_id", (s) => (s.occurrences[0].attempt_id = "secret/abc")],
    ["occurrences[1].host", (s) => (s.occurrences[1].host = "")],
    ["occurrences[0].code", (s) => (s.occurrences[0].code = "secret/abc")],
    ["occurrences[0].data", (s) => delete s.occurrences[0].data],
    ["occurrences[0].data", (s) => (s.occurrences[0].data = { file: { x: "secret/abc" } })],
    ["codes entry 0", (s) => (s.codes["run_file.invalid"] = {})],
    ["since", (s) => (s.since = "secret/abc")],
  ];

  test.each(broken)("rejects a bad %s on collect and recheck without echoing it", (field, breakIt) => {
    const s = good();
    breakIt(s);
    expect(() => checkSnapshot(s)).toThrow(`TENDER_WARNINGS ${field}:`);
    for (const r of [run([], s), run(["--recheck", "run-file.invalid/file:parked"], s, { TENDER_DONE_AT: hoursAgo(48, Date.now()) })]) {
      expect(r.code).toBe(1);
      expect(r.out).toBe("");
      expect(r.err).toContain(field);
      expect(r.err).not.toContain("secret/abc");
    }
  });

  test("accepts a valid snapshot", () => {
    expect(checkSnapshot(good())).toEqual(good());
  });
});

describe("recheck", () => {
  const done = "2026-12-18T00:00:00.000Z";
  const before = [occ("2026-12-17T20:00:00.000Z", 1), occ("2026-12-17T21:00:00.000Z", 2), occ("2026-12-17T22:00:00.000Z", 3)];

  test("is gone when the occurrences after Done stay under the threshold", () => {
    expect(recheck(snap([...before, occ("2026-12-18T05:00:00.000Z", 4), occ("2026-12-18T06:00:00.000Z", 5), occ(done, 6)]), "run-file.invalid/file:parked", done, 3)).toEqual({ state: "gone" });
  });

  test("is still when the occurrences after Done reach the threshold", () => {
    const after = [4, 5, 6].map((id) => occ(`2026-12-18T0${id}:00:00.000Z`, id));
    expect(recheck(snap([...before, ...after]), "run-file.invalid/file:parked", done, 3)).toEqual({ state: "still", detail: `Seen in 3 runs since ${done}.` });
  });

  test("refuses gone on a snapshot that may miss rows after Done, answers still at the threshold", () => {
    const after = [4, 5].map((id) => occ(`2026-12-18T0${id}:00:00.000Z`, id));
    expect(() => recheck({ ...snap(after), truncated: true }, "run-file.invalid/file:parked", done, 3)).toThrow("cannot tell gone");
    expect(() => recheck({ ...snap(after), since: "2026-12-18T01:00:00.000Z" }, "run-file.invalid/file:parked", done, 3)).toThrow("cannot tell gone");
    expect(recheck({ ...snap(after), truncated: true }, "run-file.invalid/file:parked", done, 2)).toEqual({ state: "still", detail: `Seen in at least 2 runs since ${done}.` });
    expect(recheck({ ...snap([occ(done, 1), ...after]), truncated: true }, "run-file.invalid/file:parked", done, 3)).toEqual({ state: "gone" });
  });

  test("is gone when only another cause of the same code recurs", () => {
    const other = [4, 5, 6].map((id) => ({ ...occ(`2026-12-18T0${id}:00:00.000Z`, id), data: { file: "type" } }));
    expect(recheck(snap([...before, ...other]), "run-file.invalid/file:parked", done, 3)).toEqual({ state: "gone" });
    expect(recheck(snap(other), "run-file.invalid/file:type", done, 3).state).toBe("still");
  });

  test("is gone for a key whose code left the registry", () => {
    expect(recheck(snap(before), "gone-code.x", done, 3).state).toBe("gone");
  });
});

describe("script", () => {
  const start = Date.now();
  const ago = (h: number) => hoursAgo(h, start);
  const three = { ...snap([1, 2, 3].map((id) => occ(ago(id), id, { repo: "acme-private/repo-x", ticket: `T-424${id}`, ref: `github:acme-private/repo-x#9${id}` }))), since: ago(90 * 24) };

  test("prints findings and recheck answers as JSON lines, without detail by default", () => {
    const c = run([], three);
    expect(c.code).toBe(0);
    const day = (h: number) => three.occurrences[h - 1]!.at.slice(0, 10);
    expect(c.out).toBe(`${JSON.stringify({ key: "run-file.invalid/file:parked", title: "tender: A run file tender wrote did not read back (file:parked)", body: `Hint A.\n\nSeen in 3 runs between ${day(3)} and ${day(1)}.`, facts: { code: "run_file.invalid", runs: 3 } })}\n`);
    expect(c.out).not.toContain("acme-private");
    expect(c.out).not.toContain("T-424");
    const r = run(["--threshold", "2", "--recheck", "run-file.invalid/file:parked"], three, { TENDER_DONE_AT: ago(48) });
    expect(JSON.parse(r.out).state).toBe("still");
  });

  test("fails on a bad argument, a missing snapshot or a recheck without TENDER_DONE_AT", () => {
    expect(run(["--days", "0"], three).code).toBe(1);
    expect(run(["--days", "0x10"], three).code).toBe(1);
    expect(run(["--days", "91"], three).code).toBe(1);
    expect(run(["--bogus"], three).code).toBe(1);
    expect(run(["--recheck", "run-file.invalid/file:parked"], three).code).toBe(1);
    expect(Bun.spawnSync([SCRIPT], { env: { PATH: process.env.PATH! } }).exitCode).toBe(1);
  });

  test.skipIf(!existsSync(PROTOCOL))("output passes tender's own collect and recheck parsers", async () => {
    const { parseCollect, parseRecheck } = await import(PROTOCOL);
    const s = { ...three, codes: { ...three.codes, "a_b c": { title: "T", hint: "H" } }, occurrences: [...three.occurrences, ...three.occurrences.map((o) => ({ ...o, code: "a_b c" }))] };
    expect(parseCollect(run(["--detail"], s).out)).toHaveLength(2);
    expect(parseRecheck(run(["--recheck", "a-b-c/file:parked"], s, { TENDER_DONE_AT: ago(48) }).out).state).toBe("still");
  });
});
