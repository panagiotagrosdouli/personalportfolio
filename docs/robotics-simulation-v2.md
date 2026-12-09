# Interactive robotics simulation V2

This browser demonstration is an illustrative, deterministic research-oriented simulation, not hardware validation or surveyed geodata.

## Aerial mission
- Manual and autonomous control share the same 120 Hz illustrative quadrotor body dynamics (collective motor lag, thrust, gravity, drag, attitude PD control).
- Autonomous mode uses cascaded position/velocity guidance, PI velocity feedback, jerk-limited acceleration commands, bounded attitude, quintic minimum-jerk vertical stages and look-ahead rounded cruise guidance.
- Swept scene bounds are checked before accepting motion; a blocked survey switches to manual recovery. The automatic loop is speed-limited, not forced into a fixed cinematic duration.
- Adaptive four-channel LiDAR raycasts (96 nominal, 48 constrained) record noisy ranges. A bounded 0.3 scene-unit voxel map averages duplicate returns, up to 32,000 retained voxels. It uses known simulated aerial poses, so this is not independent aerial SLAM or surface meshing.

## Ground mission
- Synthetic 180-beam planar LiDAR, biased wheel encoders, separately seeded gyroscope, and 60 Hz differential-drive dynamics.
- SE(2) EKF motion prediction with wheel/gyro increment fusion, correlative scan-to-map matching, robust point-to-line ICP refinement accepted only if the map objective improves, and covariance-aware scan updates.
- 6 cm illustrative occupancy cells; each cell is updated at most once per scan. Keyframe loop registration and anchored nonlinear SE(2) graph least squares use robust relative pose residuals. Retained scan observations are re-integrated after graph correction.
- Engineering mode exposes simulated truth, uncorrected matched-input odometry, estimate trajectory, online RMSE/RPE, modeled covariance ellipse, map coverage, loop constraints, and render FPS.
- The deterministic perimeter remains the automatic introduction and regression benchmark. The separate **Explore unknown space** mode chooses reachable free viewpoints near unknown cells using only occupancy evidence, inflated obstacles, information gain, and pure-pursuit navigation; it stops when no eligible frontier remains.
- A Web Worker processes bounded simulation batches with one request in flight. If unavailable, the main thread replays acknowledged batches for normal-length sessions; exceptionally long sessions may restart on fallback. Map rasterization uses a compact image buffer.

## Validation
Standalone execution of the TypeScript SLAM algorithms with type annotations removed, using seeds 1, 42, 2026, 9999, 123456 and the original full route:

| Metric | Original main | V2 |
|---|---:|---:|
| Mean online position RMSE | 0.0853 m | 0.0394 m |
| Complete routes | 5/5 | 5/5 |
| Contact stops | 0 | 0 |
| Runs with accepted revisit | 0/5 | 5/5 |

A separate synthetic 60-second frontier run (seed 2026) increased observed-cell fraction from 15.6% to 64.1% with zero contact stops. The physical controller was exercised on an illustrative rounded rectangle at 5.8 scene-unit cruise altitude, not a loaded campus mesh. Full build, browser geometry, frame rate and touch controls must be verified by CI on the final revision.

## Limits
The motion model is a collective-thrust approximation, not individually calibrated motor dynamics, PX4, or Gazebo. The covariance model is illustrative and does not include full marginal covariance from graph optimization. Aerial range mapping uses simulated known poses. The local courtyard is schematic; all metres refer to the illustrative rendering scale. The simulation does not establish real-world localization accuracy, navigation safety, or reconstruction fidelity.
