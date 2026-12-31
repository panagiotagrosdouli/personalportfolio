#!/usr/bin/env bash
# NOT EXECUTED. Written without access to ORB-SLAM3 or TUM-VI. Verify every argument first (see README.md).
set -euo pipefail
ORB="${1:?path to built ORB_SLAM3 checkout}"; DS="${2:?path to extracted TUM-VI room sequence}"
BIN="$ORB/Examples/Stereo-Inertial/stereo_inertial_tum_vi"
[ -x "$BIN" ] || { echo "binary not found: $BIN (build ORB-SLAM3 first)"; exit 2; }
echo "UNVERIFIED invocation: check the usage string printed by the binary, then edit this line." >&2
"$BIN" "$ORB/Vocabulary/ORBvoc.txt" "$ORB/Examples/Stereo-Inertial/TUM_512.yaml" \
  "$DS/mav0/cam0/data" "$DS/mav0/cam1/data" "$ORB/Examples/Stereo-Inertial/TUM_TimeStamps/dataset-room1_512.txt" \
  "$ORB/Examples/Stereo-Inertial/TUM_IMU/dataset-room1_512.txt" "room1_run"
