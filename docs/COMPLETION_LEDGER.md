# Product implementation — actual visual baseline and changes (2026-12-12)

PR #221 (engineering/handoff-conservation), prior tested visual baseline b0d3de94fef1d50d29d7655aa07c7daa7d651115, Actions artifact 16617903841 from run 48972838139. Reviewed actual homepage, mobile, research, projects, about, CV, contact, creative, UAV, UGV and humanoid screenshots and the 511.24 s recorded intro. Visual weaknesses: generic professional hierarchy, detached launch controls, dense and disconnected simulation interfaces, limited shot variation. Lighthouse archived mobile entry TBT 21640 ms, professional mobile LCP 5.4 s, 74% attributed to render delay; stylesheet transfer 208235 bytes in local audit. These are historical observations, not the current candidate's results.

- 86061e855d531416f2851e245fe6bfbd4f29cc8c: rebuild homepage editorial identity, dedicate a mission feature with a clear cinematic action, preserve other launch modes; shared professional design; expand thesis case study with existing dataset image, verified methodological content and clear evidence scope; improve research/about/projects/contact/creative/footer and opening cover.
- 242e9fe1666d9f7cb3d417ed834d613562a5db0d: exact authorized landing site replaces the final trajectory target, terminal readiness cannot be bypassed by nonvertical waypoint branch, require four supporting feet, finite dwell and four finite nonnegative motor readings. Isolate route-execution acceptance from the professional entry bundle; retain public reexports. Screen-only CV header redesign.
- bfd743cff4c0ae74adce4822032fc3eeec443647: unify narrative acts and live sensor strip, vary actual bounded exterior camera composition, preserve collision and visibility checks, optimize exact interior bilinear occupancy interpolation. Retain fallback at grid boundaries. Remove experimental horizontal prealignment because controlled comparisons showed longer descent and less impact margin; do not retain an inferior candidate solely because its tests pass.

Measured isolated source-derived JavaScript experiments (TypeScript annotations removed, not Vitest or browser): baseline eight terminal descents settled with 4 feet, impact .1308–.1366 m/s, terminal times 6.483–6.500 s; prealignment candidate also settled but 6.483–12.55 s and impact as high as .2423 m/s, so it was removed. First manual type-stripping attempt incorrectly removed a non-equality operator; discarded and corrected before these measurements. Exact-site / physical gate changes still require final full CI. SLAM heading-cache experiment had no reliable improvement (median 4612 vs 4630 ms) and was not committed. Unrolled interior bilinear candidate retained 20,000 exact scalar matches and 32 exact pose decisions; alternating 64-call trials baseline 1724/1649/1621 ms vs candidate 1221/1232/1135 ms (median 1649 vs 1221, approximately 26% reduction in this isolated workload). Not an application FPS or Lighthouse result.

The new product visual capture workflow builds the exact PR head without deployment, records all sitemap routes at mobile/tablet/desktop in light/dark and captures actual automatic entry. It does not replace full browser, scientific or Lighthouse gates. New screenshots have not yet been reviewed. Public website access failed DNS in shell and the web fetch was inaccessible; no full local build. Old PR #221 head 2c1d06f had passing quality, security and 3 fusion jobs; browser was still in progress at the last check (48994120384). Latest full CI pending. No new main merge or deployment. No Codex Cloud/parallel agent launch interface in this session.

---

# Phase V continuation — receiver-side handoff conservation and landing diagnostics (2026-12-12)

Exact parent PR #220 head b0d3de94fef1d50d29d7655aa07c7daa7d651115, CI [48972838139](https://github.com/panagiotagrosdouli/personalportfolio/actions/runs/48972838139): quality, three fusion benchmarks and security passed; browser audit and Lighthouse failed; deploy skipped. Browser evidence: zero occluded SLAM frames (improvement over previous run); cinematic transfer 1736 cells, old raw-equals-filtered assertion failed; cooperative terminal state land, pose 4.44,0.18,72.47, progress 0.999, no stage/result/execution/exit, 600000 ms timeout. Do not mark the mission accepted.

Changes on engineering/handoff-conservation:
- 0f5661ae12bd1e6466985e3cd130c7b6e79bcdbc: receiver requires valid shape, bounded nonnegative integer counts, raw = transferred + excluded, exclusion breakdown conservation, and independent receiver count equal to sender accepted payload. Missing accounting rejects handoff.
- 884a14b0029a755bdb19065b96101f2f57a4be05: retain previous acceptance tests and add seven corrupted/missing accounting cases.
- 42af470920ed89c478cc81832f88bba57f59becb: publish sender accounting alongside actual receiver count.
- 02e578823f33e11944e0e8ee0f75470963baea1d: replace raw-equals-filtered assumption with explicit conservation, independent sender raw counter, receiver count and all rejection categories; nonempty, contact, registration, timing and other acceptance gates remain.
- 82f92fabfb7617c8c56efe998e3ac8b517ea3592 and b200bf9009a68d72a9f433866a4623c90db30ef9: record actual cooperative terminal landing gate inputs (position, velocity, target error, tilt, force, impact speed, support, motor speed, timing, candidate status, pilot mode) once per rendered frame and retain in browser evidence. No physical control changes or timeout increase.

Isolated execution of fetched receiver guard with TypeScript annotations removed: 8/8 cases matched expected outcomes (valid + seven invalid). Not a full Vitest/build/browser run. A first diagnostic edit failed its source-match assertion; no write, corrected with once-per-frame placement. Full integrated CI on these changes pending. User authorized merge, but required gates failed; do not merge to main or deploy. Codex Cloud launch interface remains unavailable in this chat.

---

# Phase V continuation — contact guidance and map accounting (2026-12-12)

- `194f89a7c6f71a7583da04678c9372cab7da6e70`: continue the existing -0.12 m/s contact-seeking velocity reference at/above the nominal plane while the external landing gate is false. Below the plane, preserve upward position feedback. No contact gate, timeout, or impact limit relaxed.
- `20be5de4bf29917e9b432dcfa3f37c9b629aa0b5`: three terminal-guidance regression tests.
- `77bd84ac34887745bdad79cafa0ca18198bd9d91`: collect raw registered RGB-D observations independently of successful visual voxel insertion, matching the LiDAR path.
- `14663b1f9c6af83f7cb9f75fe0803f6f639b0336`: expose raw and independently counted filtered payload cells, exclusion reasons (unknown, ambiguous, elevated, clearance), and valid input dimensions; preserve all existing map filters.
- `b40fc61951a0c4ffe65066d14aa50df0bee6c26b`: assert conservation, independent payload count, conflicting evidence rejection and malformed input dimensions.

Isolated direct execution of fetched source logic after removing TypeScript annotations (not Vitest or the full application): five terminal-guidance cases passed, including three unverified contact heights (.18, .1805, .181 m) with -0.12 m/s command, .177 m with +.0048 m/s command, and verified contact at .18 m advancing the route index. Three map cases passed: valid input 3 raw = 1 transferred + 2 excluded (1 unknown, 1 elevated); contradictory input 1 raw = 0 transferred + 1 ambiguous; malformed dimensions yield zero transfer and invalid shape. The first attempt at type stripping had a syntax error; corrected and reran successfully. These are isolated logic checks, not an end-to-end landing, build, typecheck, browser, or scientific mission pass.

Re-read historical failed job [150559620238](https://github.com/panagiotagrosdouli/personalportfolio/actions/runs/48948804872/job/150559620238): 47/241 occluded SLAM frames, 1761 transferred prior cells, cooperative 600000 ms timeout. User-provided run 48971740824 returned no jobs via the connector. Do not infer a new pass. P0 integrated landing, P1 consumer-side handoff reconciliation, P2 visual geometry, P3 scientific validation, P4 performance, P5-P7 portfolio/product/release acceptance remain open. No merge or deploy. Codex Cloud task-launch interface unavailable in this chat; shell DNS prevented repository clone. Continue with the exact branch in a provisioned environment.

---

# Phase V continuation — CI evidence, 2026-12-12

Source: [CI run 48948804872](https://github.com/panagiotagrosdouli/personalportfolio/actions/runs/48948804872), head `6814163c7f167319a3a2799222789e7bf9d26990`. Quality, production dependency audit and all three research fusion benchmarks passed. Browser audit failed; deployment skipped.

| Surface | Lighthouse performance repeat 1 / 2 |
|---|---:|
| Entry mobile | 37 / 37 |
| Entry desktop | 58 / 59 |
| Professional mobile | 79 / 79 |
| Professional desktop | 98 / 98 |

Accessibility, best practices and SEO were 100 on all eight runs. Mandatory performance gate remains FAIL. Mobile entry long tasks reached 856 ms; profiling attribution is not proof of GPU execution time.

Browser audit also reported 47 occluded UGV observations out of 241, transferred prior count 1761 differing from the raw retained count, and cooperative mission timeout after 600000 ms. Cooperative terminal evidence had two inspection goals, 406 observed columns, state land, pose 5.00,0.18,72.69 and progress 0.999; no accepted stage, result or humanoid execution. Do not equate return/landing selection with verified touchdown.

Commit `82066ec3820a7d17fdb77e986fe1db2e3f47f468` publishes retained raw prior count when RGB-D acquisition adds cells, rather than only when LiDAR scans publish. This fixes a stale telemetry path by source inspection; the new revision's runtime validation is pending. The audit also compares raw retained cells against the filtered transfer; investigate this distinction independently, with explicit conservation of accepted plus excluded counts and an independent count of actual transferred values. Do not weaken the acceptance checks or alter filtering to make them pass.

No fresh local build or browser run was possible in the continuation session (repository clone failed DNS; no Codex Cloud task execution interface). Existing CI evidence is from the prior revision. No merge or deployment performed.

# Product acceptance ledger · Phase V

Draft [PR 220](https://github.com/panagiotagrosdouli/personalportfolio/pull/220) from 41baa96. [Recovery checkpoint](EXECUTION_CHECKPOINT.md). All open Phase IV and earlier gates below are retained.

| Requirement | Status | Evidence and next check |
|---|---|---|
| First visit | PARTIAL | The first [prototype capture](evidence/phase5/initial-excerpt.csv) reached the sensor excerpt in 105 events at 10.05 s wall and 10.06667 s simulation. A parallel software-rendering stress attempt stopped at 2.41667 s simulation under the slow-renderer guard. Test resume and exit separately. |
| Scientific continuity | UNVERIFIED | 91107fc gates the next cooperative controller step on camera batch resolution. Compare accepted observations, not submitted GPU work, across synchronous and fenced runs. Preserve the observed-map and contact checks. |
| Regression | PARTIAL | Root and prefixed exports built and 362 Vitest tests passed. [Ground pedestrian experiment](evidence/phase5/ground-pedestrian-study.csv) records three seeds and five policies for 15 s each. This is a synthetic control experiment. |
| Production | PARTIAL | [Deployment verification](evidence/phase5/production.txt) passed for a01806e including all eight canonical routes, launch metadata and PDF. The public CV contained 89764 bytes. Local Pages audit generated a tagged A4 PDF with one page. No deployment of 41baa96 or 91107fc verified. Only an unrelated project was visible in the connected Vercel team. |
| Release | BLOCKED | No authorization to merge. Check [main CI](https://github.com/panagiotagrosdouli/personalportfolio/actions/runs/48947201851) and the newest draft job. The mandatory performance and integrated mission gates remain open. |

# Product acceptance ledger · Phase IV

Draft PR #219, baseline 8350991 and runtime 507cbf8. The local browser used Chromium 138 with SwiftShader and a 390 × 844 CSS viewport at DPR 2. These are instrumented software-renderer observations. A physical phone, hardware GPU timers and cross-device repeatability remain UNVERIFIED.

| Gate | State | Evidence and remaining work |
|---|---|---|
| Runtime attribution | PARTIAL | [Equal 60-frame windows](evidence/phase4/frames.csv) show first rendered event at 2.36 → 3.23 s and event 60 at 17.02 → 6.88 s. Median interval fell from 116.7 to 33.3 ms. Startup regressed by 0.87 s. Flight physics at frame 60 reached 5.48 → 5.30 s. |
| Clock and rendering separation | PARTIAL | Fixed solver increments preserved. Requested, admitted and integrated times are separate. A 0.697 display ratio replaces 1.5 under measured preview pressure. This costs image detail. Optical target size, LiDAR beam count and sensor scheduling no longer depend on display degradation. Acquisition still needs a render opportunity. No independent worker timing guarantee. |
| First visit | FAIL | [Automatic run](evidence/phase4/automatic.csv) reached 882 rendered events and 96.61667 simulated seconds before the 60 s wall budget interrupted the aerial survey. Median and p95 frame intervals were 66.6 and 133.3 ms. No browser exception. Retain the interruption status. |
| Explicit accelerated replay through aerial handoff | PASS | [Replay](evidence/phase4/replay.csv) recorded 932 survey, 61 landing, 11 landed and 2 ground frames. At 79.51 s wall time the 547.69 m survey reported 107.95 simulated seconds, peak contact speed 0.1751 m/s, four loaded feet for 0.212 s and four displayed motor speeds of 0 rpm. The observation stops at handoff. No browser exception. |
| Research and cooperative execution | UNVERIFIED | This replay uses the prescribed survey. It cannot establish unknown-map return, independent localization accuracy, autonomous landing authorization, ground completion or executed humanoid locomotion. Carry forward each open scientific gate below. |
| Regression | PARTIAL | 360 Vitest cases, 16 Python tests, TypeScript, lint and root production export passed on the runtime revision. 45 route checks per engine plus menu, theme, CV and history on Chromium 138, Firefox 153 and WebKit 26.5. Production dependency audit records four low findings and none moderate or higher. Physical accessibility testing remains open. |

The initial WebGL probe measured 8.59 s combined in program and shader log queries over 60 events. The candidate measured 0.95 s over 91 events. These windows differ in length and include driver synchronization. They cannot isolate GPU execution time. The implementation separates shader preparation across animation frames, polls parallel linking when available and retains native compilation on timeout. It keeps diagnostics enabled. The replay overlapped other local checks and is used for event ordering only.

Serve the root export with gzip. Set CHROME_PATH to Chromium and run `python3 scripts/preview-profile.py http://127.0.0.1:8173/` for the automatic case. For the replay use `python3 scripts/preview-profile.py 'http://127.0.0.1:8173/?view=portfolio' --replay`. The latter triggers the quick preview event after hydration. The profiler outputs JSON including instrumented WebGL calls and frame samples. CSV files retain selected fields rounded to 0.01 ms for wall time. The earlier automatic trace omitted contact fields. Run `python3 scripts/check-preview-trace.py docs/evidence/phase4/replay.csv` to validate order, bounded time increments, support and motor telemetry. The automatic trace correctly fails this check. This checks recorded observations and shares the application's telemetry source.

### Automatic preview performance

| Nonzero samples | Count | Median ms | p95 ms | p99 ms |
|---|---:|---:|---:|---:|
| Frame interval | 882 | 66.60 | 133.30 | 183.30 |
| Frame CPU | 882 | 4.45 | 10.90 | 22.61 |
| Aerial camera CPU | 75 | 1.50 | 3.70 | 68.01 |
| LiDAR CPU | 466 | 1.40 | 4.10 | 9.78 |

Inclusive interpolated quantiles. Timings are nested and should not be added. Nonzero CPU measurements do not count accepted observations. The interval gap warrants measuring GPU fences, asynchronous readbacks and compositor latency on hardware. Compare accepted sensor timestamps against nominal schedules before claiming sensor equivalence.

### Delivery and visual review

Local gzip export, Lighthouse 12.8.2, one run per profile on the tree of 1893020. Accessibility, best practices and SEO each scored 100 in all four cases. These automated scores do not establish accessibility conformance.

| Profile | Performance | LCP ms | TBT ms | Transferred bytes |
|---|---:|---:|---:|---:|
| Professional desktop | 100 | 539 | 0 | 249714 |
| Professional mobile | 98 | 2450 | 28 | 258163 |
| Cinematic desktop | 60 | 541 | 1776 | 2804225 |
| Cinematic mobile | 56 | 2455 | 22212 | 2812674 |

Performance gate FAIL. Against Phase III mobile entry, TBT decreased from 75355 ms but performance fell from 57 to 56. This is a single comparison with different observed mission lengths. Repeat the same-length workload before attributing the score change.

| [Before](evidence/phase4/before.webp) | [After](evidence/phase4/after.webp) |
|---|---|
| ![Earlier takeoff](evidence/phase4/before.webp) | ![Adaptive takeoff](evidence/phase4/after.webp) |

Chromium takeoff captures at 390 × 844, DPR 1. Both started after the first simulated second. The last sample after capture was 2.62 s before and 2.22 s after. The images are not synchronized. The new upper bound fits on one line. The airframe edges are softer and the sensor panel still occupies substantial image area.

### Integration checkpoint

Pages prefix smoke test PASS on 1893020. GITHUB_ACTIONS=true npm run build exported 14 pages. Chromium loaded the prefixed home, About, Research and Contact routes with reduced motion, one main landmark per page and no observed HTTP errors or page exceptions. Public Pages returned HTTP 200 with gzip and a Last-Modified date of 11 December 2026. Deployment of these changes is UNVERIFIED. No merge or deployment performed.

CI PARTIAL. On 507cbf8, [run 48946381580](https://github.com/panagiotagrosdouli/personalportfolio/actions/runs/48946381580) passed quality, production audit and all three fusion benchmarks. Browser audit was still running at this checkpoint. Check the latest PR head independently. Next reproduce the 60 s automatic interruption with sensor capture and acceptance timestamps, compare sustained GPU and acquisition cost, then trace the cooperative mode through ground return and humanoid execution. Preserve all existing acceptance thresholds.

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
