# Product acceptance ledger · Phase III

Base 17e27ff on PR #219. Runtime revisions 5aae94c (delivery), 60b3e2d (navigation), 0ef88fe (flight and startup), 20262c6 (phone layout). The integration is a draft. The local export uses the root path. The Pages prefix and published version require independent checks.

## Implementation and remaining gates

| Requirement | Status | Evidence and implementation | Acceptance gate and next action |
|---|---|---|---|
| 1–3 Integration and architecture | PARTIAL | 0ef88fe runs contact in the survey loop. The UI schedules 60 Hz guidance, 120 Hz motor and rigid-body updates and 1920 Hz near-ground contact. The renderer owns scene and RGB-D acquisition. | Record GPU and task traces on hardware before moving the renderer to a worker. No worker equivalence claim. |
| 4 Delivery and responsiveness | PARTIAL | 5aae94c adds the 800 px portrait and gzip mesh transport with source fallback. 0ef88fe defers SSAO until eligible, requests later robots by flight progress instead of wall time. | Meet all four scores on both devices twice. Profile shader compilation and sustained drawing separately. |
| 5 Distributed contact | PARTIAL | 0ef88fe uses the same physical parameters as the drop rig in autonomous and manual flight. Oblique strike, convergence and repeated contact tests in distributedGear.test.ts. | Verify live contact and characterize stability outside the tested impact range. |
| 6 Flight and motor shutdown | PARTIAL | 18/18 numerical cases with four contacts, rotor speeds below 1 rad/s and ≥0.20 s continuous support. Real browser takeoff and Escape exercised. | Capture an uninterrupted browser mission, settlement, sensor continuity and handoff. |
| 7 Vision | PARTIAL | 707a7bc. 80/160 present targets, 0/20 background detections on synthetic fixtures. | Measure a held-out rendered dataset, timing and partial-occlusion error. |
| 8 SLAM | UNVERIFIED | Existing estimator tests do not establish live consistency. | Collect timestamped ATE, RPE, NEES and map overlap under dropout and loop closures. |
| 9 Ground autonomy | PARTIAL | Prior 45/45 fixed routes on new seeds. Mesh delivery changed in 5aae94c. | Require exploration, known-free return and collision evidence in unseen geometry. |
| 10 Humanoid | UNVERIFIED | 0ef88fe stages the articulated model on demand. | Check stance drift, support and joint limits on executed routes. |
| 11 Cooperation | UNVERIFIED | Landing authorization now requires four loaded feet and the existing valid survey gate. | Trace one continuous aerial map, exploration, return, plan and executed humanoid route. |
| 12–13 Cinematic and environment | PARTIAL | 20262c6 phone takeoff reviewed. The software renderer reported a partial slow-renderer outcome. | Verify full camera continuity, scene transitions, scale and occlusions on real GPUs. |
| 14–16 Portfolio and design | PARTIAL | 5aae94c, 60b3e2d. Responsive image selection and on-demand route loading. | Complete editorial, interaction and visual review on all routes, including dark mode. |
| 17 WebKit and cross-browser | PASS | 60b3e2d and 20262c6. Two rapid runs across 3 engines, 9 routes, 5 widths. Menu focus, theme, CV and history exercised. | Preserve scripts/rapid-navigation.py in regression runs. Scope limited to this schedule. |
| 18 Mobile and accessibility | PARTIAL | 20262c6. Scrollable panel, sticky label, smaller unavailable feed and focus outline. No overflow observed in the rapid suite. | Review landscape, zoom, touch and screen reader behavior. |
| 19 Security and recovery | PARTIAL | Last production audit found four low severity dependencies. No dependency changes here. | Rerun lock audit, WebGL recovery, offline and repeated teardown tests on release build. |
| 20 Reproducibility | PARTIAL | 0ef88fe, flightStudy.test.ts and distributedGear.test.ts. | Repeat across devices and independent scenario families. |
| 21 Performance | FAIL | See measured table below. | Keep the exact existing Lighthouse gate. |
| 22–23 Integration and visual acceptance | PARTIAL | 357 Vitest cases, 16 Python checks, typecheck, lint with 4096 MiB heap and static export. Automatic entry started and Escape restored scrolling. | Complete all stages and visually inspect every state. |
| 24 CI and release | UNVERIFIED | Public homepage returned HTTP 200 with gzip, not evidence of this revision. | Inspect CI on final head, then require authorization and green gates before deployment. |
| 25–27 Continuation and sign-off | PARTIAL | PR #219 contains the runtime and evidence. | Resume at P1 with the trace described below. Keep release blocked until every open gate is measured. |

## Physical interpretation

The live solver computes contact velocity as centre velocity plus angular velocity crossed with the foot offset, in body coordinates. The world-up normal is expressed in that same frame. Each compressed foot supplies a nonnegative spring-damper force and Coulomb friction regularized below 0.02 m/s. Moments use the actual rotated lever arms. For level symmetric contact, four springs of 1800 N/m and four dampers of 38 N s/m on 1.6 kg give an undamped natural frequency of 10.68 Hz and damping ratio 0.708. These are illustrative values. Pitch, roll and sliding modes differ.

The outer solver holds external acceleration and motor torque over 1/120 s. Near the plane, 16 inner steps replace the free-flight update. The 1 m/s impact test compares peak compression against 32 inner steps with <5% relative difference under level and ±0.04 rad roll conditions with 0.25 m/s lateral motion. This is a convergence check for those cases only. The first normal impulse is integrated over the first contacting outer tick, not the entire landing.

A first integration with unchanged thrust produced 9/18 verified flights. Residual hover thrust left partial support. The final controller requests motor decay after eligible contact, retains pre-force impact evidence and checks uninterrupted support. In the 18 cases maximum speed at contact was 0.214 m/s, maximum compression 3.12 mm, maximum endpoint error 39.1 mm. The prior plane had 8.24 mm worst endpoint error. More realistic contact increased error within the 100 mm spatial gate. No physical aircraft calibration is implied.

## Browser and delivery

The original rapid WebKit errors followed requests for creative and CV route data. Restricting only those links exposed further interrupted prefetches on projects and research. Public page links now request route data when activated. Both subsequent runs used load events without network-idle delays. Chromium 138, Firefox 153 and WebKit 26.5 exercised widths 360, 390, 768, 1024 and 1440. Each run checked status, heading count and document overflow. Reduced-motion navigation and live WebGL are separate tests.

[Before](evidence/phase3/phone-before.webp) · [After](evidence/phase3/phone-after.webp)

Four binary STL resources totalled 7,722,036 bytes before packing. Gzip streams total 2,055,308 bytes. The build compares decompressed bytes with the originals. The loader falls back on unsupported or failed decoding. Asset totals do not establish total page transfer or rendering speed.

## Controlled performance checkpoint

Local static export, text assets precompressed with gzip level 6, Lighthouse 12.8.2, Chromium 138 software rendering, sequential cold sessions. Baseline is the previous runtime. A trial with an explicit GPU fence increased desktop entry TBT from 3762 to 12690 ms. It was removed. The professional path loads no robot meshes in these diagnostics. One run per cell does not establish repeatability.

[All measured surfaces](evidence/phase3/performance.csv). Values below compare baseline to the retained candidate. Other Lighthouse categories were 100 in each case.

| Surface | Performance | LCP ms | TBT ms | Transferred bytes |
|---|---:|---:|---:|---:|
| Professional desktop | 100 → 100 | 554 → 490 | 10 → 0 | 249647 → 249689 |
| Professional mobile | 97 → 98 | 2599 → 2470 | 36 → 45 | 263278 → 258138 |
| Entry desktop | 60 → 60 | 540 → 545 | 3762 → 3436 | 8475602 → 531719 |
| Entry mobile | 56 → 57 | 2593 → 2496 | 73476 → 75355 | 8489233 → 2811757 |

The desktop measurement ended before the ground-model request. Mobile included the compressed meshes. Asset transfer improved, while mobile blocking worsened. Scores are lab estimates with simulated throttling. Avoid interpreting TBT as wall-clock session length. The 390 × 844 phone visual check reached a partial slow-renderer outcome. Its screenshot shows startup only.

## Resume checkpoint

Reproduce the export with npm run build, serve out over HTTP and run python3 scripts/rapid-navigation.py against the local origin. Run npm test and npm run typecheck. For the flight study, compile lib/flightStudy.ts with the TypeScript settings in engineering-validation-20261211.md and run scripts/quadrotor-flight-study.mjs. The next performance experiment should gather a hardware WebGL trace with display draws, camera passes, compilation, JS tasks and GPU timing queries distinguished. Compare the same mission segment and the same sensor evidence before changing render scheduling. Retain all release thresholds. Following that, verify the live four-foot handoff under wind, including the mobile fallback and separate explicit research launch.

A separate Chromium 480 × 680 CPU profile recorded 51 frame events before the partial slow-renderer exit. Median/p95 frame intervals were 33.3/700 ms, main render CPU 2.4/104.2 ms, sampled draw calls 211/220 and triangles 50952/51176. The profiler included context teardown and minified functions. The trace did not reach the ground stage or measure GPU execution directly.
