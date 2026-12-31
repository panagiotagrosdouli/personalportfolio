# kitti-00-third-party-estimates

- Created (UTC): 2026-12-19T15:36:33Z
- Git: `8f7723ea1f6fea2896e18ea686f9fbc36a4af3a2` (dirty: True)
- Dataset: KITTI odometry / 00 — licence CC BY-NC-SA 3.0 (verified: True)
- Seed: 42, runs: 1, state: **completed**

Scope: recordings = REAL RECORDED DATA; reference = GROUND TRUTH; estimates = ALGORITHM ESTIMATE (third-party outputs, not run here).

| method | alignment | n | ATE RMSE [m] | 95% block-bootstrap CI [m] | rot RMSE [deg] | RPE(1 frame) RMSE [m] | drift [%] |
|---|---|---|---|---|---|---|---|
| ORB-family estimate (third-party, as bundled with evo) | se3 | 4541 | 1.303 | 1.157–1.437 | 0.7563 | 0.02812 | 0.8712 |
| S-PTAM-family estimate (third-party, as bundled with evo) | se3 | 4541 | 3.738 | 3.403–4.063 | 1.726 | 0.03492 | 1.801 |

On this sequence and under the stated alignment, 'ORB-family estimate (third-party, as bundled with evo)' has a lower ATE translation RMSE (1.303 m) than 'S-PTAM-family estimate (third-party, as bundled with evo)' (3.738 m). Their within-run 95% block-bootstrap intervals do not overlap. This is one deterministic evaluation of one recording; it does not establish that either method is generally more accurate, and the estimators' configurations are unknown or differ.

## Limitations
- Car dataset, not aerial.
- KITTI is CC BY-NC-SA 3.0: only derived metrics are published here, no trajectories.
- Estimates share the ground-truth timestamp file; their own timestamps were not recorded in the bundled files.
- Trajectory files are third-party outputs; this repository did not run the estimators or process raw sensor data in this experiment.
- Raw sensor data (images, IMU, LiDAR) were not available in the authoring environment.
- Uncertainty, loop-closure count, map quality, latency, CPU and memory are not measurable from trajectory files and are reported as not measured.
