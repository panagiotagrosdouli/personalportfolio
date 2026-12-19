#!/usr/bin/env bash
set -euo pipefail
# Run with Gazebo and bridge already active in the same ROS domain.
dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
out="${1:?Usage: mapping_smoke.sh OUTPUT_DIRECTORY}"
mkdir -p "$out"
timeout 30 ros2 topic echo /scan sensor_msgs/msg/LaserScan --once --qos-reliability best_effort --field header.frame_id > "$out/scan_frame.txt"
frame="$(head -n 1 "$out/scan_frame.txt" | tr -d "'\r")"
[[ -n "$frame" && "$frame" != "---" ]]
setsid bash "$dir/start_mapping.sh" "$frame" >"$out/slam.log" 2>&1 &
pid=$!
trap 'kill -- -"$pid" 2>/dev/null || true' EXIT
timeout 90 ros2 topic echo /map nav_msgs/msg/OccupancyGrid --once --qos-durability transient_local >"$out/map.yaml"
test -s "$out/map.yaml"
timeout 20 ros2 run tf2_ros tf2_echo map base_link >"$out/map_tf.log" 2>&1 || [[ $? == 124 ]]
grep -q "Translation:" "$out/map_tf.log"
echo "SLAM map and map-to-base transform observed"

mkdir -p "$out/navigation"
if ! bash "$dir/nav2_smoke.sh" "$out/navigation"; then
  tail -n 100 "$out/navigation/nav2.log" "$out/navigation/preflight.log" "$out/navigation/goal.log" >&2 || true
  exit 1
fi
