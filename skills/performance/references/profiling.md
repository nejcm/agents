# Profiling

Account for profiler overhead and permissions. Prefer sampling profilers for
production-like workloads; reproduce invasive profiling in a safe environment.

## CPU and Flamegraphs

Runtime, GC, kernel, and library frames may reflect app allocation or I/O
patterns; analyze before discarding them. Deep stacks do not prove excessive abstraction;
thin frames do not justify inlining. Correlate with wall time, CPU
utilization, off-CPU time, request traces, and workload phase. A CPU profile cannot explain time spent waiting.

Query large artifacts (`.cpuprofile`, heap snapshot) by loading them into sqlite,
one row per sample or node, instead of reading them. A frame without a source
mapping is not yet a diagnosis. Without a paired before/after capture to diff,
call the finding a hypothesis.

## Memory

Distinguish:

- **Leak**: retained live objects grow across equivalent workload cycles.
- **Expected growth**: caches, pools, JIT, or workload state reach a bounded steady state.
- **Churn**: high allocation and collection without sustained retention.
- **Native growth**: RSS rises while the managed heap stays flat.

Compare repeated heap snapshots or allocation traces and their retaining paths.
Exercise cleanup paths: listeners, timers, subscriptions, caches, file handles,
connections. Do not infer a leak from RSS growth alone.

## Load Tests

Verify the load generator is not saturated. Track:

- Throughput and completed work
- p50, p95, p99, and max latency
- Error, timeout, and retry rates
- CPU, memory, GC, network, disk, database, and pool saturation
- Coordinated omission and open- versus closed-loop behavior

Warm up runtimes where relevant, isolate setup from measurement, and use
production-like payloads and data cardinality. Compare runs on equivalent
environments.
