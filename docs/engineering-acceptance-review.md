# Engineering portfolio acceptance — multidisciplinary review

Original baseline: fc639633. Review branch: exact narrative and professional/scientific communication. Scope preserves existing approved scene sequence, mechanics and public research scope.

## Narrative provenance
The owner explicitly selected the older narrative in 748b5ad on 2026-12-10, including the 2025 internship and 2026 MEng completion. All five labels, titles and paragraphs restored verbatim. Shared source also drives the loading cover and accessible transcript. Independent acceptance snapshot checks exact rendered copy. Unit tests cover progress thresholds. Scientific explanations are a separate layer and do not rewrite the personal narrative.

## Review and acceptance
| Requirement | Status pending new CI | Changes / evidence |
|---|---|---|
| Inspect current main and history | PASS | Source and conflicting history reviewed |
| Business / ECE professional identity | PARTIAL | Home, About, CV, Research, Contact copy distinguishes research, internship, interests and opportunities; no new credentials |
| Unified engineering journey | PARTIAL | Connected mission described on Home; existing landing-to-SLAM-to-humanoid gates retained; reduced-motion story now matches flight |
| DUTH campus | PARTIAL | Existing licensed reference, OSM footprint and terrain provenance retained; no survey-grade verification |
| UAV dynamics | PARTIAL | Fixed-step 120 Hz model, thrust cone, motor lag, landing and collision gates inspected; existing tests retained; no aircraft identification or hardware validation |
| Scientific SLAM | PARTIAL | Clarified raw encoder baseline versus exaggerated legacy baseline, scan-time position error, estimated pose and simulated metrics; numerical estimator preserved |
| Humanoid | PARTIAL | Existing paired optical modules, bounded joint targets, LIPM/IK support tests reviewed; professional final caption; no full-body dynamics or independent rendered realism review |
| Exact narrative | PARTIAL | One runtime source, rendered exact-text and reduced-motion tests, progress-boundary unit tests; owner selection confirmed; latest rendered CI pending |
| Professional homepage | PARTIAL | Immediate skip and existing CV links retained; copy emphasizes completed thesis, internship, and clear mission scope; recruiter/device review pending |
| All-page editorial review | PARTIAL | All eight public route sources and creative work reviewed; factual claims retained; wording clarified; external facts not independently authenticated |
| Premium UX/accessibility | PARTIAL | Scrollable full transcript, mobile continuation and tests; existing theme and design retained; screenshots and real-device visual review pending |
| Verification | NOT VERIFIED | Prior quality job passed; new revision needs fresh CI, cross-browser, Lighthouse and rendered evidence; no tests removed |
| Deployment | NOT VERIFIED | Production verification now checks all eight public routes plus revision and PDF; branch has not been merged or deployed |
| Acceptance report | PARTIAL | Source-level changes documented; record actual run results separately |

No simulated telemetry is claimed as measured hardware data. Raw odometry integrates measured simulated encoder increments without scan/gyro corrections; the legacy biased baseline is not the displayed matched-input reference. Existing physics, SLAM and humanoid algorithms deliberately not rewritten without identified numerical defects. Existing public thesis-only policy, one-time automatic tour and immediate skip remain intact. Performance, aesthetics, external link reachability and real-device behaviour require actual evidence, not inference from CI.

## Follow-up from actual baseline browser evidence (fc639633)
The previous release had mobile Lighthouse performance 41/100, desktop 59/100, with mobile simulated blocking time 84,990 ms. Compact-screen and data-saving visitors now explicitly launch the mission from the professional homepage; desktop first-visit automatic playback is preserved. New mobile audit requires direct CV access and no unsolicited renderer. Performance improvement must be measured, not presumed.
The baseline humanoid portrait occupied 38.83% of the viewport height. A closer, lower frontal camera with collision fallback and actual projected-bounds telemetry is now used; the browser gate requires a fully visible, sufficiently large initial portrait. No rig physics or joint limits changed.
Baseline CV PDF had a nearly empty second page containing duplicated contact information. All three contact channels are retained in the header and the duplicated contact section is hidden only in print. New one-page PDF acceptance gate required.

## Owner-directed scientific continuity
Restore the exact historic story, retain the established physical landing gate and frozen completed local-map gate, and explicitly communicate what the drone transfers to the ground robot. The UI distinguishes a nonempty aerial prior from retained aerial observations without a local prior and an independent mapping fallback. The full mapped browser mission now requires a nonempty actual prior and visible handoff explanation after settled landing, followed by a completed local map before humanoid. The final caption expresses research interests as interests, not completed hardware research. The public homepage relates the simulation to safer autonomous navigation. New rendered verification is pending; no claim of perfect physical realism or hardware validation.

## Approved editorial direction and accelerated story
The short story now uses 3× simulated-time playback, explicitly labeled; the full engineering exploration remains at 1×. From the baseline 107.8 s aerial + 15.5 s local simulation and the visible landing/map/greeting holds, the nominal presentation target is about one minute on capable hardware. Actual rendering and loading can take longer. No fixed-step integrator, route, collision, motor rundown or completed-map gate changed. The new browser audit independently exercises the full accelerated mission, exact historical text, ordered landing/map/greeting and automatic professional handoff, recording wall time rather than making an unsupported 60 s guarantee. Preview telemetry is simplified; flight controls and research mode retain diagnostics. The homepage contains a compact editorial research sequence with a separate status for simulated stages, completed diploma thesis and future research interest; it does not reintroduce a laboratory dashboard or claim a deployed predictive control system. Actual visual and performance verification remain pending.
