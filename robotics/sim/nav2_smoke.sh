#!/usr/bin/env bash
set -euo pipefail
# Requires live Gazebo, bridge and SLAM in the same ROS domain.
dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
out="${1:?Usage: nav2_smoke.sh OUTPUT_DIRECTORY}"
mkdir -p "$out"
python3 "$dir/configure_nav2.py" "$out/nav2.yaml"
setsid ros2 launch nav2_bringup navigation_launch.py use_sim_time:=true autostart:=true params_file:="$out/nav2.yaml" >"$out/nav2.log" 2>&1 &
pid=$!
trap 'kill -- -"$pid" 2>/dev/null || true' EXIT
deadline=$((SECONDS+120))
until timeout 5 ros2 lifecycle get /bt_navigator 2>/dev/null | grep -q '^active'; do
  if (( SECONDS >= deadline )); then
    tail -n 100 "$out/nav2.log" >&2
    exit 1
  fi
  sleep 2
done
bash "$dir/navigation_preflight.sh" >"$out/preflight.log" 2>&1
python3 "$dir/navigation_goal.py" 1.0 0.0 --timeout 90 >"$out/goal.log" 2>&1
cat "$out/goal.log"
