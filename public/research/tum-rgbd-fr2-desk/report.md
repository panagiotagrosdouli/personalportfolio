# tum-rgbd-fr2-desk-third-party-estimates

- Created (UTC): 2026-12-19T15:36:32Z
- Git: `8f7723ea1f6fea2896e18ea686f9fbc36a4af3a2` (dirty: True)
- Dataset: TUM RGB-D / rgbd_dataset_freiburg2_desk — licence CC BY 4.0 (verified: True)
- Seed: 42, runs: 1, state: **completed**

Scope: recordings = REAL RECORDED DATA; reference = GROUND TRUTH; estimates = ALGORITHM ESTIMATE (third-party outputs, not run here).

| method | alignment | n | ATE RMSE [m] | 95% block-bootstrap CI [m] | rot RMSE [deg] | RPE(1 frame) RMSE [m] | drift [%] |
|---|---|---|---|---|---|---|---|
| ORB-family estimate, per-frame trajectory (third-party, as bundled with evo) | se3 | 2223 | 0.008144 | 0.007527–0.008803 | 0.9931 | 0.003582 | 3.526 |
| ORB-family estimate, monocular keyframe trajectory (third-party, as bundled with evo) | sim3 | 122 | 0.0079 | 0.006947–0.008794 | 0.9107 | 0.007196 | 3.102 |

On this sequence and under the stated alignment, 'ORB-family estimate, monocular keyframe trajectory (third-party, as bundled with evo)' has a lower ATE translation RMSE (0.0079 m) than 'ORB-family estimate, per-frame trajectory (third-party, as bundled with evo)' (0.008144 m). Their within-run 95% block-bootstrap intervals overlap, so this measurement does not separate the two methods. This is one deterministic evaluation of one recording; it does not establish that either method is generally more accurate, and the estimators' configurations are unknown or differ.

## Limitations
- Handheld Kinect recording in an office; not an aerial platform and without IMU.
- Ground truth from motion capture covers the whole trajectory; alignment is fitted on the same poses it is scored on (standard ATE practice), which hides global frame errors.
- Trajectory files are third-party outputs; this repository did not run the estimators or process raw sensor data in this experiment.
- Raw sensor data (images, IMU, LiDAR) were not available in the authoring environment.
- Uncertainty, loop-closure count, map quality, latency, CPU and memory are not measurable from trajectory files and are reported as not measured.
