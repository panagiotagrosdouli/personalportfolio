# Cooperative round trip

Integration checkpoint based on main 98252d3. No deployment. Changes selected from #249 (snapshot ownership), #256 (browser context checks), #257 (receiver correspondence), #259 (stopping envelope, observation-aware routing and reverse pursuit) and #260 (clarity floor). #251 and #254 were already on main. The #243 and #250–255 offline variants, including the longer deadline, are not part of live control. The historical #258 ledger records zero verified returns in 204 trials. Keep those data separate from this controller.

## Failure analysis

At 60 Hz with the nominal seed, two-tick command batches and no prior, the main uncertainty-CV run rejected motion on 2,147 of 2,160 exploration ticks. Plant travel was 0.00146 m. The #259 candidate at 43fcac9 traveled 2.151 m with the captured prior but returned without a frontier. Choosing a shorter round trip alone still yielded zero frontiers in the matched nominal replay. Repulsion alone pushed the estimate toward the perimeter where an observed stopping disk could no longer fit. Some intermediate noisy trials entered the pedestrian crossing and had contact. These were rejected.

Planning now waits up to 0.5 s for the initial range/bearing observation. It prices both legs of a reachable frontier, saturates information gain, and adds a soft wall penalty beyond hard inflation. The first reached frontier starts the return. The 36 s exploration, 30 s return, six-second stall and three-unit acceptance limits are intact. The internal docking target is tighter at one unit. Near launch, point-to-line registration can reuse the original scan independently of rolling map corrections. In high range noise a local polynomial filter is used only for that registration. Raw measurements still drive occupancy and braking.

The cooperative range/bearing sensor samples at 20 Hz instead of 4 Hz. This is a changed simulated sensor assumption. The 2.7 m range, visibility, random dropout and noise model are retained. The #259 stopping-disk check is an alternative after rejection by the long prediction horizon. It requires fresh observations, measured speed, observed static clearance, signed range braking, the uncertain forecast and the measured-position reach disk through modeled stop. The latency, friction and speed-error assumptions do not guarantee physical safety.

A straight 15-tick command hold still stalled in one noisy replay after scan smoothing. The production loop instead reevaluates commands every two plant ticks even when a message contains 15 ticks. Worker restart replays the same partition-independent loop. Standalone ground study arms holding commands for a full batch remain stress tests.

## Reproduction

Run from the repository root with Node 24 and the lockfile installed.

```sh
npm ci --legacy-peer-deps
d=$(mktemp -d)
node_modules/.bin/tsc --strict --skipLibCheck --target es2022 --module commonjs --outDir "$d" lib/groundMissionStudy.ts lib/cooperativeGroundLoop.ts lib/humanoidRoute.ts
node scripts/cooperative-round-trip.mjs "$d"
npm test -- --maxWorkers=2
npm run typecheck
NODE_OPTIONS=--max-old-space-size=4400 npm run lint
GITHUB_ACTIONS=true npm run build
PG_WIDTH=1280 PG_HEIGHT=800 python scripts/cooperative-trace.py "$BASE_URL" --replay
PG_WIDTH=390 PG_HEIGHT=844 python scripts/cooperative-trace.py "$BASE_URL" --replay
REQUIRE_PERFECT_LIGHTHOUSE=1 LIGHTHOUSE_REPEATS=2 python scripts/release_audit.py
```

Serve out under /personalportfolio and set BASE_URL to that origin and prefix. Set CHROME_PATH and CHROMIUM_EXECUTABLE_PATH to the Chromium executable. The release audit also needs Firefox and WebKit. Match the replay exit, actual execution report, portfolio visibility and overlay removal. A trace process exit code by itself does not establish completion.

## Measured ground evidence

[Per-run output](evidence/ground/cooperative-round-trip.json) includes the prior digest. Three scenarios × two prior conditions × two message partitions give 12 passing replays, six distinct deterministic trajectories. Each reached one measured frontier, returned within 0.036 m of the physical start, had no contact or blocked ticks and yielded a 12-step corridor plan. This offline test does not authorize or execute the humanoid. The captured prior is from 013297b. Future actor positions and physical pose are evaluation inputs only in the study.

| Scenario | Error without prior (m) | Error with prior (m) |
| --- | ---: | ---: |
| Nominal | 0.0080 | 0.0099 |
| Noisy LiDAR | 0.0292 | 0.0301 |
| Low traction | 0.0104 | 0.0127 |

Forecasts were scored every 0.25 s at eight horizons through 2 s. Mean ADE/FDE in metres across six configurations were 0.329/0.683 for live CV, 0.374/0.843 for acceleration, 0.323/0.671 for adaptive-window CV and 0.341/0.700 for a CV Kalman filter. All 870 evaluation origins had forecasts. All sampled errors fell inside the live envelope. These observations overlap in time. Coverage is descriptive and may indicate conservatism. No calibration set was fit and no split-conformal claim is made. The small offline adaptive improvement has no matched closed-loop safety evidence, so it does not replace the live model.

## Browser checkpoint at 84eb136

[Terminal events and measured flight windows](evidence/ground/cooperative-browser.json) are from the built export. The two Chromium 158 SwiftShader sessions ran concurrently with development checks. They used the explicit quick replay entry, DPR 1 and actual aerial sensing. Both recorded spatial acceptance, an explored frontier, return, a 1.62 m route, all 12 steps, verified sampled execution and automatic portfolio reveal with the overlay removed. No JavaScript errors, blocked plant ticks or pedestrian conflicts were recorded. Both first reported plant positions matched the initial (100, 380) units. Final plant displacement was measured from that first motion event. The visitor-clearance gate withheld the optional wave. A verified stance can end the presentation without authorizing the gesture. Execution checks assess the articulated reference and geometry, not contact forces.

| CSS viewport | Inspection goals | Landing error | Transferred cells | Ground travel | Return error | Route samples | Flight FPS | Achieved scale |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 390 × 844 | 1 | 1.43 cm | 1752 | 4.063 m | 1.14 cm | 462 | 5.55 | 0.405× |
| 1280 × 800 | 2 | 2.33 cm | 2018 | 4.062 m | 0.82 cm | 467 | 3.96 | 0.285× |

FPS and scale use differences in rendered-frame counts and integrated physics time between the first and last positive-time flight samples before landing completion. The windows are not representative device tests. An earlier mobile run held after the third inspection when the corridor became invalid. A half-metre tracking reserve alone still allowed this failure on desktop. Final selection also keeps the full inflated footprint within the existing 12 m operating radius. These two completions do not establish reliability across renderer schedules.

## Release blockers

The production build, type check, lint and all 460 tests passed locally. The production-only audit reported four low findings and none moderate or higher. The full dependency audit reported 17 findings including four high and one critical. The release audit recorded 48 cross-browser checks. Lighthouse accessibility scored 100 across eight reports, performance ranged from 18 to 99, and the perfect-score gate failed. The export was rebuilt during the audit, so those reports are diagnostic and cannot certify a single revision. Rerun against an immutable export before release.

Keep the branch undeployed. Profile sensor fence wait and display GPU queue depth separately on hardware. Cooperative optical readback currently blocks the next guidance frame. Preserve measurement ordering, fixed physics and the clarity floor when testing a bounded queue. Verify the default entry watchdog separately from explicit replay. Audit the inherited flight controller's use of plant state during takeoff and final approach before claiming estimator-only autonomy. More sensor seeds, traction levels and independent prediction calibration are still required.

The separate automatic-entry test failed with partial-slow-renderer at 2.033 simulated seconds on 390 × 844 DPR 2 software Chromium. The last reported interval was 483.2 ms with six scans and zero visual updates. The existing protective interruption and benchmark assertions remain enabled. Reproduce with `PG_PREVIEW_EXPECT_AA=false python scripts/preview-continuity.py "$BASE_URL/"`. The two explicit replays bypass this first-visit load guard by design.
