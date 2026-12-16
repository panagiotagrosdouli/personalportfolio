# Portfolio quality roadmap — phase 1 candidate

Baseline: main `cd9211d60f7d8a7165cf0f30208da9ac16325c0c`; [CI 49521159864](https://github.com/panagiotagrosdouli/personalportfolio/actions/runs/49521159864). Quality (lint, typecheck, 125 test files, static build), three numerical benchmark jobs, production dependency audit and functional browser audit passed. Production audit failed the mandatory repeated Lighthouse gate; deployment skipped. First-repeat entry mobile performance 38, desktop 59; mobile LCP 5408.6 ms and TBT 8363 ms. Other categories 100 on those entry reports. These are lab observations of the baseline, not this change or field metrics.

## Scope of this candidate

- Make the professional homepage the default entry; retain all mission choices and the guarded, shareable `?view=experience` introduction. No simulation algorithms, renderer quality, routes, credentials, or research content removed. The choice to stop unsolicited autoplay is a product behavior change, not an audit-specific switch.
- Preserve the original guarded preview lifecycle, partial outcomes, WebGL fallback and reduced-motion behavior in the explicit guided entry. Test ordinary default entry on desktop and mobile for absence of unsolicited 3D assets/overlays and availability of CV and launch controls.
- Preserve the strict 100/100 Lighthouse category requirement and existing lab budgets; expand repeated measurement to default entry, compatibility professional entry and guided preview (mobile and desktop, twice). The guided preview must still pass; no release bypass. TBT is a lab proxy, not measured INP.
- Update the visible mission copy and source documentation. No visual acceptance or improved scores claimed until the candidate's actual CI reports and screenshots are reviewed.

## Remaining work and acceptance

| Axis | Work and evidence required |
| --- | --- |
| UI/UX | Review real screenshots across both themes and five viewport sizes, preserve portrait, thesis, creative work and CV; owner design approval |
| Performance | Compare repeated per-entry Lighthouse and real-device startup, CPU/GPU timings, frame intervals, resource bytes and memory/cleanup; measure mobile LCP and INP in field where possible; optimize the renderer without reducing scientific sampling silently |
| UAV | Paired nominal/adverse flight runs with fixed seeds, free-flight jerk and contact metrics, landing error, sensor coverage and no false completion |
| UGV | Ground-truth vs estimated pose, ATE/RPE, NEES and uncertainty, occupancy, dynamic-obstacle clearance, route completion/holds under dropout and slip |
| Humanoid | Map-conditioned start/goal, LIPM/IK and support/contact diagnostics, stance error and clearance; no hardware claim |
| Cooperation | Actual authorization, UAV-to-UGV data lineage, exploration/return, verified humanoid execution; retain blocked and partial outcomes |
| Scientific evidence | Independent frozen evaluation, all failures retained, units/seed/revision recorded; no claim that simulated results are thesis or physical hardware results |
| Production | Exact-head CI, dependency/security audit, CV, metadata, accessibility, browser matrix, owner approval and verified deployed revision |

Status: candidate only; no merge or deployment. Local full build and real-device checks were not available during authoring. Do not mark any acceptance gate complete until actual evidence exists. No extra backend or libraries introduced.

## Phase 2 candidate — targeted computational and evidence corrections

Phase 1 exact head `d49e4d072b69be8e79fe3bba3d604241d44effc5`: quality, dependency security and all three research fusion jobs passed. Product visual evidence [49806023522](https://github.com/panagiotagrosdouli/personalportfolio/actions/runs/49806023522) and ground diagnostics [49806023116](https://github.com/panagiotagrosdouli/personalportfolio/actions/runs/49806023116) passed. Full CI [49806023112](https://github.com/panagiotagrosdouli/personalportfolio/actions/runs/49806023112) remained in progress; the production audit had already failed. Its job logs were unavailable at inspection, so no newer Lighthouse numbers are asserted.

Candidate changes:
- UAV: compute landing footprint offsets once per assessment rather than recomputing membership for every candidate; maintain the exact circular membership, order, slope and clearance calculations. Reject non-finite map origins. Reuse fallback collision-size vector in flight hot loops.
- UGV: malformed, duplicate or future observations cannot be mistaken for clear space; hold with invalid-input reason. Add paired forecast RMSE and excluded sample counts; no predictor promotion or modified valid-input clearance policy.
- Humanoid: solve the same fixed-step LIPM reference using one shared support schedule for both axes, and reject non-finite route sample timestamps. Existing support, IK and swept-footprint gates unchanged.
- Cooperation: accepted route planning must precede sampled execution to report a completed journal. Invalid numeric evidence becomes null, not zero. Prior-transfer and execution gates unchanged.
- UX: expose the optional guided URL and improve its keyboard focus and the main simulation choice hierarchy.

Regression tests added for footprint equivalence, invalid observations, paired RMSE, gait timestamps, and mission-stage order. No measured performance improvement, new simulation success rate, full visual redesign, hardware realism or production readiness is claimed. New exact-head CI and actual screenshots required; preserve previous failure evidence and all mandatory Lighthouse thresholds. No merge or deploy.

## Phase 3 candidate — presentation and measured rendering

Phase 2 exact head `96562e92a1f2cdafd6a8049cc34ddc236ff25d90`: quality, all three research fusion jobs, production dependency audit and ground diagnostics passed at inspection. Full browser and visual workflows remained in progress. Phase 1 was merged externally into main; its production audit failed, and successful deployment has not been verified.

- UI: clearer three-stage robotics editorial sequence, responsive layout, restrained campus-inspired gradient, and a link to the already documented real CC0 photograph. No new blocking image, credentials, or measured-digital-twin claim.
- Runtime: remove intermediate array allocations in sensor broad phase, retain original raycast behavior for non-unit rays, and add bounded actual visible frame intervals. Startup solver defaults and suspended intervals do not count as measured FPS.
- Optional display-only GPU elapsed-time queries, polled non-blockingly when supported, never query result before available; disjoint/unsupported are missing. Sensor CPU and final display timings remain separate. No GPU hardware claim from the software runner.
- Add duration-weighted flight error alongside existing sample RMSE and retain excluded collision rollback duration separately. New regressions exercise telemetry, ray equivalence, and unequal measurement intervals.

No measured rendering improvement, stable device FPS, full photorealism or complete autonomous mission is claimed. Actual repeated performance reports, full browser evidence, real-device measurements and owner visual review remain mandatory. No change to scientific control laws or release thresholds, no merge or deployment performed in this phase.

## Phase 4 candidate — targeted CSS transfer and paired fusion ablation

Recovered the Phase 1 Lighthouse logs for exact head d49e4d0: [CI 49806023112](https://github.com/panagiotagrosdouli/personalportfolio/actions/runs/49806023112). The second default-entry repeat measured mobile 79, desktop 99 (all three other categories 100), mobile LCP 5123.46 ms / TBT 39.5 ms, desktop LCP 1042.10 ms / TBT 0 ms. Earlier baseline entry first-repeat mobile 38 / desktop 59; these are cross-run lab observations, not controlled field measurements. Guided mobile still 38–39 with TBT 7365–8112 ms. The first mobile default-entry LCP element was the professional summary paragraph, with render delay rather than image load time. Two render-blocking CSS resources accounted for 236833 resource bytes on the uncompressed local HTTP server. Phase 2's production audit also failed; detailed logs unavailable at inspection. Phase 3 ground and product visual workflows passed; full CI had not started.

- Move 341 positive, scene-specific CSS rules into a content-versioned asset `public/mission-scene-a43b14f2.css`, preserving their relative source order within the new asset. Keep global public-page, loading, interruption and mixed selectors in the initial styles. Initial authored CSS source shrank by 36118 characters; compiled transfer savings and cascade/visual equivalence remain unmeasured.
- Start scene CSS and module loading together only on an actual mission request, wait for both before rendering, fail via the existing loading error fallback. Test request deduplication, load/error and ensure no scene CSS before launch and stylesheet presence during explicit replay in the full browser audit. No arbitrary delay or audit-specific behavior.
- Add a separate, offline ground fusion ablation (baseline, mapped process covariance, covariance intersection, combined), holding scenario seed, prior, planner and batching constant. Preserve every old policy row, all failure outcomes, and the original production control policy. Export the additional evidence to ground-fusion-ablation.json both without prior and with the captured prior. Motivation: noisy-LiDAR bidirectional replay still stalled (truth home error 0.16668 m; mean NEES 74.43 in the previous Phase 2 report), whereas the nominal and low-traction examples returned. No covariance calibration or generalization claimed.

No release thresholds changed. Do not merge before the exact-head CI and visual acceptance; no new FPS or Lighthouse score claimed.

## Phase 5 candidate — verify generalization and recover transient stylesheet failure

Phase 4 [ground diagnostics 49813921314](https://github.com/panagiotagrosdouli/personalportfolio/actions/runs/49813921314) completed successfully, including all 48 original fusion ablation rows (3 scenarios × 2 batches × 2 prior conditions × 4 variants). A successful workflow means the study ran, not that every mission returned. Verified returns across the 12 fixed conditions were baseline 11, mapped process 11, covariance intersection 10, combined 10; these are paired conditions using only three original seeds, not independent Bernoulli trials. In noisy LiDAR with the captured prior and batch 15, CI returned (2.334 cm endpoint error, mean NEES 10.676) and combined returned (1.714 cm, 19.834), while baseline stalled (16.668 cm, 74.430). At batch 2 on that same scenario and prior, both CI variants failed while baseline and mapped process returned. No candidate promotion is justified. Phase 4 security and three fusion benchmark jobs passed; full quality, browser and visual acceptance were not yet complete when inspected.

- Add two preselected additional seeds (19001, 19002) per scenario, both batches and both prior conditions, in a distinct 96-trial workflow. Preserve original seeds, existing 48 ablation rows, control policies and prior provenance. Include per-trial position RMSE, NEES/NIS sample counts, all-outcome endpoint error, returned-only endpoint error, paired return wins/losses and missingness. No confidence interval based on correlated scan samples and no claim of hardware validation.
- Fix a lifecycle issue in Phase 4: a rejected stylesheet promise inside React.lazy would poison the module for the remainder of the page session. Gate scene mounting separately on stylesheet readiness, retain concurrent module/style loading, and allow a fresh launch after dismissing a transient CSS failure. Add a real browser regression that aborts the stylesheet request, verifies no inert underlay or scene, removes the network failure and relaunches in reduced-motion mode.
- No new estimator is enabled in the live mission, no CSS/physics acceptance thresholds are relaxed, and no new Lighthouse or physical FPS values are claimed. Exact-head tests and visual verification remain pending.
