#!/usr/bin/env bash
set -euo pipefail
command -v ros2 >/dev/null || { echo "Source ROS 2 Jazzy first" >&2; exit 2; }
for topic in /clock /scan /odom /map /global_costmap/costmap /local_costmap/costmap; do
  echo "Checking $topic"
  timeout 20 ros2 topic echo "$topic" --once --qos-reliability best_effort >/dev/null
done
for node in /planner_server /controller_server /bt_navigator /behavior_server; do
  state=$(timeout 10 ros2 lifecycle get "$node")
  [[ "$state" == "active [3]" ]] || { echo "$node: $state" >&2; exit 1; }
done
# tf2_echo is continuous; require evidence of a transform before timeout.
log=$(mktemp)
trap 'rm -f "$log"' EXIT
for pair in "map odom" "odom base_link"; do
  read -r parent child <<< "$pair"
  rc=0
  timeout 8 ros2 run tf2_ros tf2_echo "$parent" "$child" --ros-args -p use_sim_time:=true >"$log" 2>&1 || rc=$?
  [[ "$rc" == 0 || "$rc" == 124 ]] && grep -q 'Translation:' "$log" || { cat "$log" >&2; exit 1; }
done
timeout 10 ros2 action info /navigate_to_pose | grep -Eq 'Action servers: [1-9][0-9]*'
echo "Preflight passed; verify scan frame, command routing and collision safety separately."
