# Robotics realism V4

## Scope
Campus layout, mapped footprint, terrain, building geometry and robot mesh geometry remain unchanged.

- The ground vehicle uses independent torque-limited wheel surface speeds, first-order motor lag and bounded acceleration-dependent tyre slip. Encoder increments come from motor rotation rather than ground distance; the visual wheel angles follow the same motor travel. Collision safety remains a discrete body-footprint test, not a contact solver.
- The aerial simulator generates noisy body-frame specific force, illustrative Euler-rate gyro, attitude observations, 5 Hz local GNSS and 10 Hz barometric altitude. Three position/velocity Kalman blocks predict from measured acceleration and update from noisy position observations. After the known initial state, the estimator receives no exact simulator pose. Raycasting generates measured ranges; the reconstruction transforms sensor-local rays with the estimated pose. This is GNSS/IMU/barometer fusion, **not** visual-inertial odometry, independent lidar SLAM or geodetic GNSS.
- Drone-only procedural carbon weave, paint microtexture, roughness and clearcoat; optional synthesized rotor sound based on independent simulated RPM and camera distance. Sound is off until explicitly enabled. The humanoid uses quintic sagittal foot swing, gaze/head lag, variable blink intervals and finger/wrist motion; this is kinematic animation rather than whole-body dynamics or measured lip sync.
- The browser audit keeps collision and handoff assertions, allows longer software-renderer teardown waits and checks that aerial mapping uses the new sensor estimate.

## Standalone numerical verification
Five full ground routes (seeds 1,42,2026,9999,123456): 5/5 completed, no contact stops, 5/5 accepted revisits. Mean online position RMSE approximately 4.60 cm (vs ~40 cm matched-input raw wheel odometry) in illustrative scale. V3 was ~3.70 cm under the easier no-slip model: V4 does not claim better absolute accuracy.
Three frontier runs: 15.4–15.6% initially to 64.0–64.3% at 60 simulated seconds, no contact stops.
Five 60-second analytic aerial trajectories: estimated position RMSE 13.9–14.5 cm, 300 GNSS and 600 barometer observations per run. Three physical synthetic rounded-perimeter flights: 3/3 completed, 13.9–14.6 cm aerial navigation RMSE; maximum instantaneous position error below 0.38 scene units.

All numeric checks above are isolated execution of the TypeScript algorithm bodies with type annotations removed, not Vitest/Chromium or hardware validation. New tests are committed; final CI and real screenshots remain necessary. Parameters, surface maps and audio are illustrative, not hardware calibrated. Full VIO, lidar-based aerial loop closure, full-body balance, measured phoneme alignment, ray-traced rendering and photogrammetry remain out of scope.
