#!/usr/bin/env bash
set -euo pipefail
dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
out="${1:-/tmp/robotics-smoke}"
mkdir -p "$out"
export ROS_DOMAIN_ID="${ROS_DOMAIN_ID:-73}"
export GZ_PARTITION="${GZ_PARTITION:-robotics-smoke-$$}"
pids=()
cleanup() {
  for pid in "${pids[@]}"; do kill -TERM -- "-$pid" 2>/dev/null || true; done
  for pid in "${pids[@]}"; do wait "$pid" 2>/dev/null || true; done
}
trap cleanup EXIT
setsid gz sim -s -r --headless-rendering "$dir/world.sdf" >"$out/gazebo.log" 2>&1 &
pids+=("$!")
setsid ros2 run ros_gz_bridge parameter_bridge --ros-args -p config_file:="$dir/bridge.yaml" >"$out/bridge.log" 2>&1 &
pids+=("$!")
for topic in /clock /scan /odom /tf; do
  timeout 60 ros2 topic echo "$topic" --once --qos-reliability best_effort >"$out/${topic#/}.yaml"
  test -s "$out/${topic#/}.yaml"
done
echo "Sensor/bridge smoke passed; navigation not tested."
