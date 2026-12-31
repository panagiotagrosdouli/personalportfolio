# Ground robot simulation (initial scaffold)

Target: ROS 2 Jazzy and Gazebo Harmonic on Ubuntu 24.04. Install ros-jazzy-ros-gz and ros-jazzy-slam-toolbox using the official installation instructions. This world is synthetic, not a real recording. No navigation or SLAM performance is claimed.

Start the world with:
```sh
gz sim -r robotics/sim/world.sdf
```
In another sourced ROS terminal:
```sh
ros2 run ros_gz_bridge parameter_bridge --ros-args -p config_file:="$(realpath robotics/sim/bridge.yaml)"
```
Verify /scan, /odom, /clock and /tf before enabling SLAM. The scan frame must be connected to base_link via a static transform verified against the model. Next steps: validate bridge message types, add SLAM Toolbox configuration and Nav2, then record ground truth and run controlled experiments. Not executed in the authoring environment.
