---
name: performance
description: Use when the user asks to profile, benchmark, load-test, or speed something up, reduce latency, memory, CPU, bundle size, query time, or cost, or investigate a slowdown, leak, or performance regression.
category: workflow
---

# Performance

Find bottlenecks, validate their causes, and improve efficiency. Optimize for
measurable user and system outcomes, not synthetic scores.

Scope: CPU and event-loop hotspots, memory and leaks, benchmarks and load tests,
database queries, algorithmic and I/O work, frontend delivery and Core Web
Vitals, production latency, saturation, and cost.

## Workflow

1. Define the workload and success metric, and write the claim you expect to
   ship ("export is 30% faster at p50 on the 60k-row dataset"); for latency, track p50, p95
   and p99, since a median can hide a tail regression. Record hardware,
   runtime, dependency versions, data volume, concurrency, warm-up, and config.
2. Read the harness for what it times, counts, and ignores. Check machine load
   (`uptime` against `nproc`). Establish a baseline with at least 5 runs per
   side, alternating A, B, A, B when comparing; report median and range.
3. Profile the representative workload. Separate CPU, I/O, lock contention,
   memory pressure, downstream latency, and load-generator limits.
4. Rank findings by total impact and confidence; focus on code the project controls.
5. Form one falsifiable hypothesis and make the smallest relevant change.
   Order candidates cheapest first and stop when one meets the target: don't do
   it; don't do it again; do it less; do it later; do it when they're not
   looking; do it concurrently; do it cheaper.
6. Re-run the same benchmark; compare before/after, including resource use and
   correctness. A gap inside run-to-run variation is no measurable difference.
7. Check for shifted bottlenecks, regressions, and operational tradeoffs. Add a
   budget or regression test when practical.

When results are noisy or irreproducible, fix the experiment before recommending
code changes. When iterating, keep a change only if it beats noise with
correctness intact; otherwise revert it before the next. Never stack untested
changes.

## Before Trusting a Number

- **Name the limiter.** Say what stops it from being 2x faster: CPU, memory
  bandwidth, I/O, a lock, a downstream call, the load generator.
- **Check the ceiling.** A speedup larger than the optimized fraction allows
  (Amdahl), or throughput above memory, disk, or network bandwidth, means the
  measurement is wrong.
- **Tune every side.** Run each as production does: release build, production
  flags, cache warmth, same data and versions. One side on defaults compares
  configurations, not implementations.
- **Confirm the work ran inside the timed region**: no unawaited async, lazy
  evaluation, dead-code elimination, cache hits, or setup leaking in or out.
  Count errors and non-success results; rejections are fast, timeouts slow.

## Changes

- Cache only with explicit keys, freshness, invalidation, capacity, and behaviour on failure.
- Parallelize only independent, bounded work.
- Tune pools, GC, worker counts, and concurrency only after measuring saturation and tail latency.
- Every optimization can move cost elsewhere: report its effect on memory, tail latency,
  throughput, complexity, readability, and operational risk.

## References

Read `references/profiling.md` before running a CPU or memory profiler, reading a profile or heap
snapshot, or designing a load test.

Use tools already in the project. Check current docs before introducing new ones.

## Rules

- Measure before optimizing; do not guess from code shape.
- Do not trade readability or operational safety for negligible gains.
- Keep production changes incremental, observable, and reversible.
- Treat thresholds as workload-specific budgets, not universal pass/fail numbers.

## Deliverables

1. Workload and environment
2. Baseline, method, run count, and variability
3. Evidence and ranked bottlenecks
4. Root-cause hypothesis, named limiter, and confidence
5. Recommended or applied change
6. Before/after results using the same method, led by a verdict: faster, slower,
   no measurable difference, or inconclusive (limiter unnamed, a side untuned, or
   errors or work unchecked; name the gap)
7. Tradeoffs, limitations, rollback, and next bottleneck
8. Regression guard or monitoring recommendation
