# Mapping experiment protocol

Status: configuration authored, runtime unverified. Install ros-jazzy-slam-toolbox and ros-jazzy-nav2-map-server. Start Gazebo and bridge as described in README.md.

1. Inspect `ros2 topic echo /scan --once` and verify the actual frame and the model's sensor offset. Ensure no existing publisher owns the same transform.
2. Run `bash robotics/sim/start_mapping.sh ACTUAL_SCAN_FRAME`. The script expects live clock, scan, odometry and TF.
3. Drive manually in a collision-free area with a ROS teleoperation tool. Verify map -> odom -> base_link -> scan frame and inspect /map in RViz.
4. Record /clock, /scan, /odom, /tf, /tf_static, /map and /cmd_vel using rosbag2. Save the map with nav2_map_server map_saver_cli to a local output directory.
5. Check map resolution, occupied/free/unknown cells and compare to independently rasterized world geometry. Ground-truth pose logging and quantitative map comparison are still pending. Do not interpret odometry as ground truth.

The current world is intentionally minimal; add bounded walls and asymmetric landmarks before meaningful loop-closure experiments. No autonomous navigation is claimed.
