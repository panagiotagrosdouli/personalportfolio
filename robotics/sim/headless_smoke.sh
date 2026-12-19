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
for pair in "/clock rosgraph_msgs/msg/Clock" "/scan sensor_msgs/msg/LaserScan" "/odom nav_msgs/msg/Odometry" "/tf tf2_msgs/msg/TFMessage" "/ground_truth/poses tf2_msgs/msg/TFMessage"; do
  read -r topic type <<< "$pair"
  echo "Waiting for $topic ($type)"
  file="$out/${topic//\//_}.yaml"
  if ! timeout 90 ros2 topic echo "$topic" "$type" --once --qos-reliability best_effort >"$file"; then
    tail -n 100 "$out/gazebo.log" "$out/bridge.log" >&2
    timeout 10 ros2 topic list -t >&2 || true
    exit 1
  fi
  test -s "$file"
done
echo "Sensor/bridge smoke passed; navigation not tested."

if ! bash "$dir/mapping_smoke.sh" "$out/mapping"; then
  tail -n 100 "$out/mapping/slam.log" "$out/mapping/map_tf.log" "$out/gazebo.log" "$out/bridge.log" >&2 || true
  exit 1
fi
echo "SLAM smoke passed; autonomous navigation not tested."
