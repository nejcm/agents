#!/bin/sh
# One tab-separated line per tool: <tool> <pass|fail> <path|-> <version|-> [<hint>]; exit 1 when a line fails.
# The JS runtime is one line: node, else bun, else node's fail.
# Args: directories tried after PATH for python3 and bash (default: Homebrew's).
[ $# -gt 0 ] || set -- /opt/homebrew/bin /usr/local/bin
case $(uname -s) in Darwin) mac=1 ;; *) mac="" ;; esac
hint() { if [ -n "$mac" ]; then printf %s "$1"; else printf %s "$2"; fi; }

on_path() (
  IFS=:
  for d in $PATH; do
    for n; do printf '%s\n' "${d:-.}/$n"; done
  done
)

at_least() {
  major=${1%%.*} rest=${1#*.}
  [ "$rest" != "$1" ] || rest=0
  minor=${rest%%.*}
  [ "$major" -gt "$2" ] || { [ "$major" -eq "$2" ] && [ "$minor" -ge "$3" ]; }
}

# $1 tool, $2 $3 minimum major and minor (- -: any), $4 hint, $5 "first": only the first candidate may pass;
# candidate paths on stdin, first pass wins.
check() {
  first="" later=""
  while IFS= read -r p; do
    [ -x "$p" ] && [ ! -d "$p" ] || continue
    if [ -n "$first" ] && [ "${5-}" = first ]; then later=${later:-$p}; continue; fi
    if v=$("$p" --version 2> /dev/null < /dev/null); then ran=1; else ran=""; fi
    v=$(printf '%s\n' "$v" | sed -n '1s/^[^0-9]*\([0-9][0-9]*\(\.[0-9][0-9]*\)*\).*/\1/p')
    [ -n "$first" ] || first=$p fv=${v:--} fran=$ran
    if [ -n "$ran" ] && { [ "$2" = - ] || { [ -n "$v" ] && at_least "$v" "$2" "$3"; }; }; then
      printf '%s\tpass\t%s\t%s\n' "$1" "$p" "${v:--}"
      return 0
    fi
  done
  if [ -n "$first" ] && [ -z "$fran" ]; then
    printf '%s\tfail\t%s\t%s\t--version failed: %s%s\n' "$1" "$first" "$fv" "$4" "${later:+; also on PATH: $later}"
  elif [ -n "$first" ]; then
    printf '%s\tfail\t%s\t%s\tneeds %s.%s or later: %s\n' "$1" "$first" "$fv" "$2" "$3" "$4"
  else
    printf '%s\tfail\t-\t-\tnot found: %s\n' "$1" "$4"
  fi
  return 1
}

candidates() {
  t=$1
  shift
  on_path "$t"
  for d; do printf '%s\n' "$d/$t"; done
}

rc=0
candidates python3 "$@" | check python3 3 11 "$(hint 'brew install python' 'distro python3, 3.11 or later')" || rc=1
candidates bash "$@" | check bash 4 0 "$(hint 'brew install bash' 'distro bash')" || rc=1
on_path timeout gtimeout |
  check timeout - - "$(hint 'brew install coreutils' 'distro coreutils'); only interactive fix-issues needs it" || rc=1
if ! js=$(on_path node | check node 18 3 "$(hint 'brew install node' 'distro nodejs'), or any bun"); then
  if bun=$(on_path bun | check bun - - ""); then js=$bun; else rc=1; fi
fi
printf '%s\n' "$js"
on_path git | check git - - "$(hint "Homebrew's installer" 'distro git')" || rc=1
on_path gh | check gh - - "$(hint 'brew install gh' 'distro gh (Arch: github-cli)')" first || rc=1
exit "$rc"
