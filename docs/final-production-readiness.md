# Final production readiness — evidence checkpoint, 2026-12-11

**NOT READY.** Keep PR #215 draft and main unchanged until mandatory gates and owner approval.

## Confirmed repository state before this change
- Last verified production main: a01806ead17765fe98467571395f3bf24263f362; successful CI 48737471317.
- PRs #212, #213, #214 and integrated revision 6ddb6586c72da863fcfd26b2c25b465f095a98ac passed full existing browser/quality CI. Integrated run 48743612436 did not yet enforce strict Lighthouse scores.
- Latest strict-gate revision before this change: 2c21897df2ef849d679f40550f2a97b966c3fa73, CI 48744197192 quality passed, browser pending at retrieval.

## Measured single-run Lighthouse comparison
| Surface | baseline performance | integrated performance | baseline TBT ms | integrated TBT ms | integrated LCP ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| entry mobile | 40 | 41 | 20080.5 | 14940.5 | 5047.47 |
| entry desktop | 59 | 59 | 6531.72 | 4397 | 971.18 |
| professional mobile | 80 | 80 | 74 | 46 | 5047.42 |
| professional desktop | 99 | 99 | 0 | 0 | 968.30 |

Integrated revision: all four accessibility, best-practices and SEO category scores were 100. Mobile and desktop entry TBT decreased by ~25.6% and ~32.7% in these single lab runs; not a controlled repeated estimate. Professional mobile LCP remains ~5 s despite the responsive portrait preload. Source: CI 48743612436 browser job 149843730000. CPU instrumentation: 1118 frames, 13078.8 ms total, 6852.3 aerial sensor, 624 head sensor, 2981.5 main render. Instrumented CPU duration is not GPU timing or Lighthouse TBT.

## Rendered mission evidence from same run
- UAV 7301 integrated samples, 109.5083 simulated seconds, no blocked steps, contact verified, horizontal endpoint error 0.0080964 m, cross-track RMSE 0.262889 m, velocity tracking RMSE 1.09837 m/s, peak tilt 17.9996 deg, peak sampled jerk 560.913 m/s^3.
- Vision 90 processed/matched/fused pairs, 31 metric RGB-D pairs; sensor-only position RMSE 0.144697 m vs fused 0.143392 m; velocity 0.160150 vs 0.158974 m/s.
- UGV 116 scans, 21.3093 m truth travel, position RMSE 0.044548 m, adjacent scan RPE 0.005162 m, heading RMSE 0.130492 deg, 11564 observed cells, 990 prior cells, one loop closure. Mean NEES 22.767: estimator consistency requires investigation; no claim of calibration.
- Humanoid candidate and rendered approach 0.54 m, planned clearance 0.42 m, 320 known cells; cooperative execution absent in this exported mission. Separate cooperative test confirmed one inspection goal, not complete chain.
- No physical hardware validation. These are single rendered simulation results, not success rates.

## This change
Separate sampled physical jerk in free flight from jerk adjoining contact intervals, using a monotonic 120 Hz contact-substep count (including contact before the last substep). Preserve the original aggregate peak and all physical behavior, and add sampled controller command jerk; distinguish unavailable data from zero. Add regressions and report the same diagnostics for the 18-case numerical flight study and mission CSV. Instrument per-frame LiDAR query CPU and candidate counts without altering sensor cadence or ray intersections. These changes diagnose the high jerk, not a claim that it is fixed. Exact new results pending CI.

## Blocking work
- Strict 100/100 Lighthouse category and lab budget target unmet; repeated measurements and GPU traces pending.
- Analyze airborne jerk vs command jerk; calibrate estimator consistency and complete independent cooperative mission tests, including adverse scenarios.
- Full real-device, accessibility manual and visual screenshot review; no hardware claim.
- Security/dependency review and exact final integration revision checks.
- Owner approval, final consolidated merge, exact production deployment verification and LinkedIn preview; Vercel configuration unverified.

## Follow-up validation hardening

The strict release job now runs two independent Lighthouse passes per surface/preset (eight reports total), retains actual configuration/environment and bounded diagnostic rows from each raw report, and rejects missing, duplicated or imperfect repeats. Both quality and browser jobs explicitly checkout and verify the exact head revision instead of labeling an implicit PR merge checkout with the head SHA. The browser job timeout increases to accommodate the additional audits, not to change browser timing or metric limits. Existing production audit failure remains a blocker; the browser job retains evidence after a failed production gate. This is validation infrastructure, not an improvement to measured performance. The previous strict production step failed; full logs were unavailable while the job was still running. All new changes remain unverified until their own exact-head CI.

## Follow-up — exact CI 48748554749 and end-to-end correction

Exact head 53c3d04c21f6f06693c0fd69d3472ded630fc83d: quality and real browser audit passed; mandatory repeated Lighthouse gate failed. Entry mobile performance 40/41, TBT 25247.5/21033.5 ms; entry desktop 59/59, TBT 7432.28/7382.18 ms; professional mobile 80/81, LCP 5096.69/4951.83 ms; professional desktop 99/99. All 24 non-performance category observations were 100. No merge. In the rendered full fixed-route mission, free-flight jerk 14.2430, command jerk 16.0 and contact-adjacent jerk 560.9134 m/s^3; landing error 0.0080964 m. LiDAR candidates 4303/573408, ~99.25% filtered, 305.5 ms sampled CPU; sensor RGB-D CPU 7490/15297.1 ms. The gate failure shows no demonstrated sustained performance gain from ray filtering alone.

This revision excludes decorative sky from physical depth passes, reuses one capture-time world matrix snapshot across synchronous optical render submissions (restored before yielding), and fixes cooperative seeding to require the actual full authorization contract, not merely landed/registered. Regression tests cover state restoration and matrix snapshot behavior. The cooperative browser audit now records actual terminal mission events and requires a nominal authorized handoff, estimated return and verified humanoid execution, or fails with evidence of a timeout/hold; existing first-inspection evidence remains mandatory. This new stricter audit may fail or time out on the software runner. No measured improvement or complete mission is claimed until CI.

## Contact and dependency evidence

The existing rigid, dissipative contact law remains unchanged until a controlled compliant-contact comparison justifies a replacement. A 5 cm clearance threshold distinguishes initial supported spool-up from the first subsequent contact. New telemetry captures pre-projection downward speed, normal impulse (N·s) and peak modeled normal force, including post-liftoff force, rather than reporting the already-projected zero velocity as touchdown speed. Force is impulse divided by the fixed 120 Hz substep, not a measured physical impact force. The metrics include simulated contact during all integrated motion; collision rollback is not itself a contact-force model. Tests cover initial support vs subsequent impact. Flight study and mission CSV export the new metrics.

The preceding CI install log reported 22 total dependency vulnerabilities (5 low, 9 moderate, 6 high, 2 critical), including dev dependencies. A separate exact-head npm production audit now records the actual JSON and blocks deployment on high/critical findings or audit failure. No dependency is changed blindly and no claim is made that the production dependency tree is safe. Browser timeout expanded to 75 minutes for the new full nominal mission test and eight Lighthouse runs; numerical/browser acceptance limits remain unchanged.

## Frozen fusion evaluation

Full phase-IV covariance comparison is now part of CI, split across the three preexisting worlds. For each world, ten independent frozen seeds × four fusion policies × three conditions yields 120 trials, 360 total. Preserve completion, safe holds and failures, RMSE, NIS and NEES in exact-commit JSON/CSV artifacts. The job checks experiment completeness and unique trial identities; it does not pretend a failed navigation trial is a successful mission or select a policy automatically. The policy decision requires examining the actual distributions and navigation tradeoffs. Also records direct dependency audit summaries in CI logs for actionable remediation. New jobs remain unverified until their own exact-head run completes.

## Remediation checkpoint — exact CI 48822920130

Quality and all three frozen 120-trial fusion jobs passed. The preceding full browser test (48822084167) confirmed accepted aerial transfer (915 prior cells), contact and 7.77 cm landing error, estimated ground return (270 scans; 0 reached and 5 rejected frontiers), and 12-step 1.62 m humanoid execution, sampled against the modeled reference. Do not infer physical validation or successful ground frontier exploration. Phase-IV covariance intersection reduced nominal mean NEES from 43.19/16.93/27.73 to 1.78/2.12/1.58 in courtyard/rectangular-island/two-islands; all policies failed the low-traction 25 s budget. This is evidence for follow-up, not a fully calibrated or robust system.

Production dependency audit identified next (critical), postcss and sharp (high), with five other lower findings. Registry-resolved Next.js 16.5.1, aligned MDX and ESLint packages, and targeted transitive updates are now generated in a separate read-only candidate workflow, with actual lockfile, patch, audit, clean-install and quality evidence. No fabricated registry integrity metadata, no --force, no automatic merge. The tracked dependency versions are still unchanged until the generated candidate is reviewed and committed. Local network DNS unavailable. Existing mandatory security gate remains active.

Performance: scene-local exact-dimension BoxGeometry pooling removes redundant geometry allocations and uploads for repeated architecture without altering individual mesh transforms, topology, UVs, raycasts or materials. Counts reported in the existing frame telemetry. No reduction in draw calls or measured Lighthouse improvement claimed until CI.

## Registry-resolved security remediation

Candidate run 48831068181 produced an actual clean-install lockfile with Next.js, @next/mdx and eslint-config-next 16.5.1, and targeted transitive updates. Production audit passed with zero critical, zero high, zero moderate and four low findings. The full install still reported 18 total findings including development dependencies (1 critical, 4 high); those require separate review, not a claim of complete safety. Lint initially failed at HomeGateway.tsx for an internal plain anchor. Replaced that internal link with the documented Next Link, preserving href and styling and disabling route prefetch. Both package files are reconstructed exactly from the candidate's Git patch, with strict context and SHA-256 verification against the actual candidate workflow hashes: package-lock.json 3b8715407ab5e84a1eba47d620c116884e0bf96f1653e2ec27045adc74dce4ea, package.json 13c52aa85167f421deb24823ca1fbef2eeb041beae99baceb000f6e57fc13b25. New integration CI must still verify lint/typecheck/test/build and production/security/browser gates. No --force, no suppression and no merge.

## Main hotfix — required peer dependencies

Post-merge CI 48833044902 confirmed production audit (0 high/critical/moderate; 4 low), lint and all three fusion jobs passed. Typecheck failed at tests/missionJournalPanel.test.tsx because the regenerated lockfile omitted @testing-library/dom, and a dependency graph inspection also found missing required shiki for rehype-pretty-code. Restore both as exact direct dependencies (DOM dev-only, Shiki production), using the 25 actual registry lock entries with integrity metadata from the last successful main a01806e. Remove peer-only markers for the now-direct dependency closure; verify no previously locked package entries are changed and all required dependency and non-optional peer names resolve. No test disabled, no security version reverted. New main CI must validate installation, typecheck, unit tests, build, production audit and browser/Lighthouse gates. This is a focused main repair, not a Lighthouse fix or deployment certification.

## Main performance iteration

Main hotfix 4017251 passed quality (lint, TypeScript, unit tests, production build), production dependency audit and all 360 frozen fusion trials; static export passed. Production audit still failed and browser checkpoints were in progress at the time of this change. Previous complete browser audit 48822920130 reported 7392.5/14861.4 ms sampled aerial sensor CPU (49.74%), and Lighthouse entry mobile 41/41, desktop 59/59, professional mobile 81/80 and desktop 99/99. The current change partitions only the existing opaque facade instances by material and 32 m spatial centers, retaining original exact transforms and using full conservative computed instance spheres. This permits frustum rejection of whole out-of-view batches at low altitude; may increase draw calls when the entire campus is visible. No optical resolution, physical model, capture cadence or lighting changes. Permanently hidden illustrative fallback roots are detached only after successful mapped construction, retained for deduplicated disposal. Actual aerial/display triangle and draw-call counters are now retained in the browser audit, with batch/retired-root counts. No quantified improvement claimed before the new run.

## Bounded asynchronous full-mode optical candidate

Complete main hotfix run 48835394924 passed quality, production security, all frozen fusion experiments, static export and rendered browser checkpoints (failures: []), but not Lighthouse. Entry mobile 49/40 with TBT 25608/20371 ms; desktop 59/59 with TBT 7347/7313 ms; professional mobile 80/79 and desktop 99/99. Aerial optical CPU was 7334.5 of 15031.2 ms across 1080 frames. Professional mobile first repeat LCP 4993.6 ms, 73% render delay; CSS 207457 bytes uncompressed, portrait 23154 bytes. These are bottleneck indicators, not direct GPU timings.

This isolated candidate extends bounded async readback to noncooperative 1x flight at the original capture cadence, with distinct same-tick RGB, axial depth and forward targets, a single outstanding batch and complete settlement before reuse. Capture-time pose, velocity, covariance and evaluation truth are copied. The accelerated path retains its existing scheduling, fixes synchronous submission error handling and shares depth publication/registration with the full mode. The cooperative authorization path remains synchronous for this comparison. Actual sensor resolution and physics are unchanged. Async wall wait is separately identified from CPU render submission time; batches may be delayed or discarded due to backpressure/lifecycle, so effective delivered rates, image updates, localization error and real browser mission evidence must be compared. Regression tests cover snapshots, failure settlement and invalidation. No quantified improvement or new deployment claimed before exact candidate CI.

## Completed independent comparisons and airframe draw-call candidate

Requested main job 150185508690 (run 48837955910) finished: only Lighthouse failed; browser audit failures [] and full static build/evidence upload passed. Both repeats entry mobile 40, desktop 59, professional mobile 80, desktop 99; all other categories 100. Entry desktop TBT 4235.5/4332 ms, mobile 17006.5/16727 ms. Main CPU frame totals 9297.5 ms / 1118 frames (8.32 ms/frame), aerial 3176 ms; previous main 15031.2 ms / 1080 frames (13.92 ms/frame). Candidate PR 216 run 48843163571: quality, security, all 360 experiments and browser route/mission checks passed, Lighthouse failed; 6319.2 ms / 1159 frames (5.45 ms/frame), aerial 412.6 ms (submission rather than synchronous GPU wait). Entry mobile TBT 16046/16882 ms, desktop 3728/3819.5 ms. These are separate runner comparisons, not GPU benchmarks. PR 217 run 48844868395 passed quality and browser checks, failed Lighthouse; same-compiler scope change saved only 166 raw bytes, 74 gzip, 91 Brotli. Do not combine the CSS candidate solely to claim significant savings.

This iteration extends the existing rigid-robot geometry batching helper to direct fixed quadrotor mesh children only. Same material, shadow flags, vertex layout, transformed triangles and original sensor housing are preserved. Rotor groups and transparent blades remain independent. Tests compare all transformed triangle vertices, resource lifetime and separate articulated children; browser audit retains airframe mesh counts and asynchronous batch counts. Geometry merge can alter draw ordering for coincident opaque surfaces and increase nonindexed vertices; actual rendered fidelity, draw calls, perception and Lighthouse must still be measured. No threshold change and no merge.
