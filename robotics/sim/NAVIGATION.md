# Nav2 baseline (ROS 2 Jazzy)

Use the installed nav2_bringup Jazzy parameter file as the baseline; copy it to a local working directory and retain all required server parameters. Do not substitute an incomplete parameter file.

Configure:
- planner_server: NavfnPlanner, A* enabled.
- controller_server: DWB, differential-drive kinematics.
- global costmap: map frame, static layer, obstacle layer, inflation layer.
- local costmap: odom frame, rolling window, obstacle and inflation layers.
- Both costmaps: base_link, footprint [[0.25,0.225],[0.25,-0.225],[-0.25,-0.225],[-0.25,0.225]], /scan LaserScan source.
- use_sim_time: true throughout.
- Start SLAM separately; do not start AMCL concurrently.
- Inspect cmd_vel message type and velocity smoother routing against the installed Jazzy version.

Launch the configured navigation stack with:
    ros2 launch nav2_bringup navigation_launch.py use_sim_time:=true params_file:=/absolute/path/nav2_params.yaml

Check lifecycle states, TF and costmaps before sending a goal:
    python3 robotics/sim/navigation_goal.py 1.0 0.0 --timeout 60

Use simulation only. Verify cancellation and zero velocity before subsequent trials. Record goal status, independent ground truth, path length, collisions and minimum obstacle clearance. Report failures as well as successes. Repeat across predefined start/goal pairs. No performance results or runtime verification yet.
