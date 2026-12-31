#!/usr/bin/env bash
set -euo pipefail
dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
command -v ros2 >/dev/null || { echo "Source ROS 2 Jazzy first" >&2; exit 2; }
# Use the actual frame from the bridged LaserScan, not an assumed name.
scan_frame="${1:-}"
[[ -n "$scan_frame" && "$scan_frame" != base_link ]] || { echo "Usage: $0 ACTUAL_SCAN_FRAME (inspect /scan header first)" >&2; exit 2; }
for topic in /clock /scan /odom /tf; do
  timeout 15 ros2 topic echo "$topic" --once >/dev/null || { echo "No data on $topic" >&2; exit 1; }
done
ros2 run tf2_ros static_transform_publisher --x 0 --y 0 --z 0.12 --roll 0 --pitch 0 --yaw 0 --frame-id base_link --child-frame-id "$scan_frame" --ros-args -p use_sim_time:=true &
tf_pid=$!
trap 'kill "$tf_pid" 2>/dev/null || true' EXIT
ros2 launch slam_toolbox online_async_launch.py slam_params_file:="$dir/slam.yaml" use_sim_time:=true
