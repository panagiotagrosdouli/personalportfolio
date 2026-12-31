# Robotics platform bootstrap

Independent development only; no portfolio routes or thesis data. This branch is a fresh scaffold, not a copy of the unpushed Claude evaluation framework.

## First vertical slice
TUM-VI room stereo-inertial recording, ORB-SLAM3 v1.0-release (commit 0df83dde1c85c7ab91a0d47de7a29685d046f637). Obtain the dataset from the official TUM-VI site and keep it outside git. Verify the upstream executable interface and calibration against the selected recording.

Build ORB-SLAM3 according to upstream instructions, then run:
```sh
bash robotics/scripts/run_tum_vi.sh /absolute/ORB_SLAM3 /absolute/sequence /absolute/settings.yaml /absolute/timestamps.txt /absolute/output
```

Status: script not executed against raw data. No SLAM results claimed. Record ground truth, frame conventions, dataset checksum, software versions and run logs before evaluation. Next: integrate the existing evaluation framework once available, then ROS 2/Gazebo ground robot, PX4 SITL, cooperation and web replay. No deployment until validated.
