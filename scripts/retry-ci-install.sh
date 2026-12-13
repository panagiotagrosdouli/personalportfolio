#!/usr/bin/env bash
# Retry network-dependent installation only, never a test or release gate.
set -u
if (( $# == 0 )); then
  printf 'Usage: %s COMMAND [ARG...]\n' "$0" >&2
  exit 64
fi
for delay in 5 15; do
  "$@" && exit 0
  status=$?
  printf 'Installation attempt failed (exit %s); retrying in %s seconds.\n' "$status" "$delay" >&2
  sleep "$delay" || exit $?
done
# Preserve the final command exit code: failed setup must fail the audit.
"$@"
