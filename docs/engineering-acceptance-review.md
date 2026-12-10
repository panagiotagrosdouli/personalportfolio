# Engineering portfolio acceptance — multidisciplinary review

Original baseline: fc639633. Review branch: exact narrative and professional/scientific communication. Scope preserves existing approved scene sequence, mechanics and public research scope.

## Narrative provenance
748b5ad and dac39598 contain conflicting versions. Latest recorded main wording is preserved verbatim; original owner-approved text remains unverified. A shared five-chapter source drives both rendered flight and accessible transcript. Independent acceptance snapshot checks the complete displayed labels, titles and body in both experiences. Unit tests cover progress thresholds. No text was silently declared owner-approved.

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
| Exact narrative | PARTIAL | One runtime source, rendered exact-text and reduced-motion tests, progress-boundary unit tests; owner approval unavailable |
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
