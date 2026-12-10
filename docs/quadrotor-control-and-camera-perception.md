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

## Executed numerical comparison

The exact numerical modules at ae5f801ec8ba8fffbf071137f2022c3f7dd64013 were fetched and verified against Git blob hashes before local TypeScript compilation and Node execution. Only a type-only Vector3 declaration was supplied locally; no graphics runtime was mocked for this numerical study. All 18 cases reached the modeled contact gate.

| Metric (mean over nine cases per policy) | Previous reference | Rate-limited reference |
| --- | ---: | ---: |
| Peak sampled actual yaw rate (deg/s) | 77.158 | 48.783 |
| Peak tilt (deg) | 17.999 | 17.973 |
| Segment cross-track RMSE (m) | 0.331 | 0.382 |
| Velocity target RMSE (m/s) | 1.222 | 1.457 |
| Peak sampled jerk (m/s³) | 517.28 | 519.43 |
| Simulated duration (s) | 76.515 | 61.387 |
| Endpoint error (m) | 0.00602 | 0.00645 |

The mean per-run peak actual yaw rate decreased by 36.8%, but tracking RMSE and sampled jerk did not improve overall. These are deterministic model cases, not statistical confidence intervals, real vehicle data, or end-to-end rendered flights. The straight nominal-wind case took approximately 53.0 versus 21.0 simulated seconds. The campus lap duration remained approximately 109.4 simulated seconds. No global performance claim follows.

Reproduce from the repository with dependencies installed:

```sh
npx tsc --strict --skipLibCheck --target es2022 --module commonjs --outDir /tmp/pg-flight-study lib/flightStudy.ts
node scripts/quadrotor-flight-study.mjs /tmp/pg-flight-study evidence "$(git rev-parse HEAD)"
```

## Synchronized RGB-D translation

The known north-aligned camera orientation allows a translation estimate from paired backprojected 3D feature positions: camera displacement = previous local point minus current local point. Bilinear depth sampling requires finite, locally consistent depth. Median consensus rejects outlier correspondences. In full quality an eligible RGB pair can also carry synchronized depth; the worker produces an optional metric translation and gated horizontal velocity observation. Accelerated mode retains bounded planar image tracking and independently sampled depth reconstruction. This is not a general six-degree-of-freedom pose estimator or calibrated VIO.

Local numerical verification of exact source at d80d6374dd17c19e895bcf2f60f81d9b494d3375 recovered a known image shift (4, -3) px as (3.9986, -3.0127) px with 28 accepted tracks. Empty texture was rejected. An ideal analytic RGB-D correspondence fixture recovered (0.2, -0.5, 0.3) m with seven of eight matches, rejecting the injected outlier; missing depth was rejected. These fixtures establish limited numerical behavior, not camera accuracy in the rendered campus.

Outstanding: exact final CI and browser recordings; visual review of all flight legs; true estimated-state feedback control; autonomous aerial viewpoint selection; occupied aerial-to-ground registration; full visual SLAM; general person detection; full cooperative mission verification and performance measurements.

## Integrated preview and rendered vision release gates

The combined browser audit at cec2a73 (run 48608768520) recorded 59 processed RGB pairs, zero matched pairs, zero fused visual updates and 4,224 reconstructed depth returns in its 1× cinematic benchmark. These are historical measured values, not results from the revised tracker. The audit failed separately because the Research page contained an unapproved section; the approved page scope has been restored without removing the implementation or this report.

The revised preview scheduler reserves two consecutive downward RGB opportunities before granting the single outstanding asynchronous readback to a due auxiliary sensor. When both depth and forward RGB are overdue, it alternates them. Downward image pairing retains estimated capture-time positions, using their difference and average estimated altitude for a planar pinhole displacement prior. The prediction is a search centre, not an observed feature displacement. The bounded worker first searches full resolution; if it fails, half-resolution box-filtered frames can provide a coarse search centre, followed by full-resolution forward/backward consistency and consensus. Textureless frames remain invalid. No scene-object positions are supplied to the matcher.

Regression tests cover scheduling, capture-pose signs, a synthetic shift outside the local search window, and rejection of flat images. Browser audit now separately records processed and matched pairs, accepted fusion updates and depth reconstruction in accelerated and cinematic playback. Both rendered campus benchmarks require at least one matched pair; this is a minimum functional gate, not evidence of metric visual odometry accuracy. Fusion can correctly reject observations. The new implementation has not yet been validated in completed browser CI; performance, depth sampling coverage, match accuracy and full cooperative mission outcomes still require verification.

Playback modes share the sensor pipelines but differ in presentation, rendering budget and mission policy. A 3× playback request scales simulated time, not physical rotor or vehicle velocity; fixed integration steps remain unchanged and rendering load can slow progression. Engineering mode exposes evidence; the experimental cooperative mode may end in hold or failure. No successful hardware or general-person-detection claim follows.
