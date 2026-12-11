# Engineering validation · 11 December 2026

Base 4d93fda. The integration combines #216 c02aa10 and #217 0a8d645. The only overlapping file was the readiness report. Both entries were retained. Flight changes are in 0b74cdb and ground changes in 2386c01. Local source trees matched the GitHub trees. No deployment was performed.

## Ground experiment

Three maps × ten paired seeds (7101–7110) × three friction coefficients. The existing robust controller, noise 1.2, loop closure and 1500-step deadline were held fixed. Completion requires all waypoints, low residual linear and angular speed, at least 12 scans and no active recovery. RMSE is the arithmetic mean of per-run position RMSE in metres including failures, with no alignment. See [baseline](evidence/2026-12-11/traction-old.csv) and [candidate](evidence/2026-12-11/traction-new.csv).

| Friction | Completed before → after | Mean RMSE before → after | Mean ticks before → after |
|---|---|---|---|
| 0.95 | 30 → 30 | 0.05832 → 0.05782 | 1376.6 → 1398.3 |
| 0.35 | 30 → 30 | 0.04043 → 0.04117 | 1393.7 → 1410.9 |
| 0.15 | 0 → 30 | 0.22748 → 0.05246 | 1500 → 1420.9 |

All groups recorded zero blocked ticks. Severe-slip recovery attempts fell from 51 to zero. A trace of seed 7101 showed overshoot and repeated heading correction near the east corner. The old linear distance rule allowed full demand down to 35 units. At 140 units/s and ideal braking of 100 units/s² the stopping distance is 98 units. The new corner and terminal speed envelope is sqrt(2ad), with a = 1.2 m/s² below 0.15g. The 0.35 rad turn threshold exempts nearly straight segments. The separate obstacle limit remains active. Actuator delay and lateral demand prevent treating this as a stopping guarantee. Moderate friction shows a small RMSE regression. The first seed informed development, so this is a regression study with no independent generalization claim.

Compile each revision separately, then use the candidate script against each output directory.

```sh
node_modules/.bin/tsc --strict --skipLibCheck --target es2022 --module commonjs --outDir ../compiled lib/phaseFourBenchmark.ts lib/flightStudy.ts
node scripts/traction-study.mjs ../compiled
node scripts/quadrotor-flight-study.mjs ../compiled ../flight-results "$(git rev-parse HEAD)"
```

## Flight and sensing

The inelastic normal impulse removed descent velocity before eligibility was checked. The new gate retains the largest incoming 3D speed at positive impulses after 5 cm clearance. A hard strike cannot be erased by later support. The simulation's existing 0.25 m/s budget is a design limit, equivalent to 0.05 J translational energy at 1.6 kg. It is not a measured gear tolerance. A single-plane contact still omits load distribution and compliance.

[Flight trials](evidence/2026-12-11/flight.csv) yielded 18/18 contact-verified both before and after. Maximum incoming speed was 0.17085 m/s, maximum endpoint error 0.00824 m and worst cross-track RMSE 0.41466 m. The 30/60/120/144 Hz and irregular schedule regression checks ten seconds of simulation. This does not measure rendered FPS. A 2 m/s drop regression demonstrates that a hard impact remains observable despite zero final vertical velocity.

The pre-ground-change phase-four subset recorded 60 true positives, 100 false negatives, zero false positives and 20 true negatives in the synthetic marker study. Recall was 37.5%. Independent camera calibration, consistency, exploration, human motion and complete cooperative execution remain unverified.

## Release evidence

- Node 24.24.0. Baseline 330 tests. Candidate 348 tests across 96 files, 16 Python checks, TypeScript and static export passed. ESLint exhausted the default heap, passed with 4096 MiB, then passed on changed ground files. Production npm audit reported four low-severity package findings in the KaTeX chain and none higher. This is not a full application security review.
- Chromium 138 reduced-motion smoke checks returned HTTP 200, one h1 and no document overflow on nine routes at 390 and 1440 px. Firefox and WebKit binaries were unavailable. No claim of full browser or accessibility coverage.
- Scoped Tailwind comparison saved 166 raw, 74 gzip and 91 Brotli bytes. Historical job 150185508690 failed the perfect Lighthouse gate. #217 job 150196356264 failed it too, with mobile entry blocking time over 16 seconds. #216 had passed quality, dependency and three research jobs at inspection, with browser validation pending.
- One local mobile Lighthouse 12.8.2 run per surface at 0b74cdb scored entry 46/100 and professional 96/100 for performance, with 100 for accessibility, best practices and SEO on both. LCP was 3978/2556 ms and TBT 66742/40 ms respectively. Software rendering and concurrent work limit comparability. These are diagnostic results, not final release measurements. No checks were relaxed.
- Public homepage HTTP 200 confirmed availability only. The integrated revision's remote checks, production rollout and post-deployment checks are unverified. See the [open gates](MASTER_ENGINEERING_SPECIFICATION.md).
