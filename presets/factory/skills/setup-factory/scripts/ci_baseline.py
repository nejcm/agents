#!/usr/bin/env python3
"""One CI workflow's baseline line from `gh run list --status success --json databaseId,headSha,attempt,startedAt,updatedAt` on stdin."""
import datetime
import json
import statistics
import sys


def seconds(run):
    start, end = (datetime.datetime.fromisoformat(run[k].replace("Z", "+00:00")) for k in ("startedAt", "updatedAt"))
    return int((end - start).total_seconds())


def summary(runs):
    runs = [r for r in runs if r.get("conclusion", "success") == "success"]
    if not runs:
        return "unavailable: no successful runs"
    first = [r for r in runs if r["attempt"] == 1]
    reruns = f"needed a rerun: {len(runs) - len(first)} of {len(runs)} successful runs"
    if not first:
        return f"unavailable: no first-attempt success; {reruns}"
    times = [seconds(r) for r in first]
    # gh lists newest first.
    return (f"median {statistics.median(times):g}s, max {max(times)}s over {len(first)} runs, "
            f"{first[-1]['headSha'][:7]}..{first[0]['headSha'][:7]}; {reruns}; latest run {first[0]['databaseId']}")


if __name__ == "__main__":
    print(summary(json.load(sys.stdin)))
