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
