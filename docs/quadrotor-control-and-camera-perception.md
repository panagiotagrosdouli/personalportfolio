# Quadrotor control and camera-based perception

## Changes and physical scope

The previous survey heading directly followed the velocity target, including near-stationary corrections. The new reference uses a shortest-arc angular difference, a 0.6 m/s command deadband and a 0.85 rad/s rate limit. The rendered YZX attitude remains the actual integrated state. The existing dynamics uses a 120 Hz internal step, illustrative rigid-body parameters, bounded thrust/attitude and motor response; ideal onboard-state feedback remains a modeling assumption, not validated estimator-driven flight. The original route is unchanged. The mapped cinematic flight now also requires contact evidence (height, speed, tilt, endpoint, ground impulse) before settling/handoff. A fallback route ending airborne is not a landing; it can only yield unverified aerial evidence. Physical collision rollback is a simplified constraint, not modeled impact dynamics.

## Camera processing

The stabilized north-aligned simulated camera renders 128×96 RGB frames. Grayscale conversion, Shi–Tomasi-style minimum gradient eigenvalue, patch search, local backward consistency, ambiguity rejection and median consensus run in a single bounded Web Worker. Inlier vectors are drawn on the actual corresponding image, not generated from scene positions. Invalid texture, excessive delay, altitude variation and worker failure do not produce artificial tracks. At most one pair is processed at a time; delayed observations are rejected for fusion. Reduced/accelerated mode can process a pair when eligible; it does not guarantee tracks.

For the known downward gimbal and locally planar approximation, world horizontal velocity is (-dx,dy) times estimated height divided by focal length and frame interval, with the second component along world z. This is reduced-order optical flow, not full visual odometry or VIO. GNSS/IMU/barometer remain independent simulated measurement channels.

For axial depth d at pixel centre (u,v), WebGL rows bottom-up, north-aligned camera with focal lengths fx,fy and principal point cx,cy:
- x_world = x_est + (u-cx)d/fx
- y_world = y_est - d
- z_world = z_est - (v-cy)d/fy

Only finite valid returns are inserted in the bounded voxel map. The same backprojection is used for landing-height evidence. Depth is sampled every 8 pixels for the cloud; full local landing coverage uses stride 2. LiDAR scan ordinals remain separate. Only reconstructed ground-height returns in the declared launch-area schematic registration add weak ground-prior cells. This is not a surveyed occupied reference; no global aerial-to-UGV registration claim.

## Evaluation

`tests/flightStudy.test.ts` executes 18 paired controlled cases (three routes, three deterministic wind multipliers, previous instantaneous heading reference versus bounded heading). Same modeled dynamics, trajectory and contact gate. No scene obstacles or graphics. It reports actual outcomes, simulated time, cross-track and velocity errors, peak sampled tilt/yaw/acceleration/jerk, reference yaw rate, energy and endpoint error. Cross-track distance is to the active polyline segment, not a time-parameterized target. Sampled derivatives are not continuous extrema; rollback steps are counted separately.

`tests/aerialVisionTracks.test.ts` tests known synthetic translated image fixtures, empty texture, invalid input and planar velocity. `tests/depthReconstruction.test.ts` tests calibrated backprojection and missing depth. `scripts/browser_audit.py` records camera pairs, matched pairs, accepted visual updates and reconstructed depth returns. The test does not require feature matches in genuinely unobservable scenes.

Earlier commit 6aeef9c passed GitHub quality (249 tests, lint, typecheck, production build). Exact final revision and browser behavior require new checks. No new Lighthouse score, full autonomous cooperation, full visual odometry, general person recognition, or verified physical GPU performance is asserted.
