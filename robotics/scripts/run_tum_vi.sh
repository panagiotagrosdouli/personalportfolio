#!/usr/bin/env bash
set -euo pipefail
if [[ $# != 5 ]]; then
  echo "usage: $0 ORB_ROOT SEQUENCE SETTINGS TIMESTAMPS OUTPUT" >&2
  exit 2
fi
root=$(realpath "$1")
seq=$(realpath "$2")
settings=$(realpath "$3")
timestamps=$(realpath "$4")
mkdir -p "$5"
out=$(realpath "$5")
exe="$root/Examples/Stereo-Inertial/stereo_inertial_tum_vi"
vocab="$root/Vocabulary/ORBvoc.txt"
for f in "$exe" "$vocab" "$settings" "$timestamps"; do
  [[ -s "$f" ]] || { echo "Missing input: $f" >&2; exit 2; }
done
[[ -x "$exe" && -d "$seq/mav0/cam0/data" && -d "$seq/mav0/cam1/data" && -s "$seq/mav0/imu0/data.csv" ]] || { echo "Missing executable or stereo/IMU inputs" >&2; exit 2; }
expected=0df83dde1c85c7ab91a0d47de7a29685d046f637
actual=$(git -C "$root" rev-parse HEAD)
[[ "$actual" == "$expected" ]] || { echo "Unexpected backend commit: $actual" >&2; exit 2; }
[[ -z "$(git -C "$root" status --porcelain --untracked-files=no)" ]] || { echo "Backend has tracked modifications" >&2; exit 2; }
[[ ! -e "$out/run.log" ]] || { echo "Choose a fresh output directory" >&2; exit 2; }
cd "$out"
printf '%s\n' "$actual" > backend-commit.txt
sha256sum "$settings" "$timestamps" "$vocab" > inputs.sha256
printf 'started\n' > status.txt
trap 'printf "failed\n" > status.txt' ERR
"$exe" "$vocab" "$settings" "$seq/mav0/cam0/data" "$seq/mav0/cam1/data" "$timestamps" "$seq/mav0/imu0/data.csv" run 2>&1 | tee run.log
[[ -s f_run.txt ]] || { printf 'missing trajectory\n' > status.txt; exit 1; }
printf 'trajectory produced; evaluation pending\n' > status.txt
