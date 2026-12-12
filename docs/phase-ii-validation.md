# Phase II validation · 11 December 2026

Integration base 341f3ce (merged #218). Evidence for the detector, overload guard and independent drop rig is in fa6c53e. This is a draft engineering evaluation. Production approval remains open.

## RGB-D attribution

[Paired results and drop data](evidence/2026-12-11/landing-perception.json) retain the same 180 synthetic cases, seeds, depths, field of view, range limits and original labels. The historical detectable field describes the original protocol, which excluded dim targets. We report all physically present samples in the denominator. The legacy detector accepted 60/160. The new detector accepts 80/160 with 0/20 false positives on the background-only fixtures. This small, restricted negative set cannot establish real-world precision.

A dim patch still has both red and blue more than 100 levels above green. In the new branch the weaker channel must be at least 80% of the stronger and green at most 25% of the weaker. This recovered all 20 dim cases while retaining the legacy bright branch, component connectivity, ambiguity rejection and depth checks. The remaining 80 misses are evenly split between total occlusion, unavailable depth, competing targets and 9 m range beyond the 8 m gate. These remain abstentions. Partial occlusion shifts the visible centroid and produces 144 mm position RMSE compared with 6 mm for clear targets. Synthetic aligned pixels cannot validate latency, real camera calibration or illumination robustness.

## Contact model

A separate two-second drop experiment uses heave, X/Z rotation and X translation. The four assumed feet lie at (±0.25, −0.18, ±0.20) m relative to the centre. Each unilateral normal force is max(0, 1800δ + 38δ̇) N during compression or unloading in contact. The force is zero in free flight. A shared tangential impulse is limited by 0.65 times the normal impulse and the effective mass at the foot plane. The model omits yaw, individual foot slip, structural failure, thrust and large rotations. Parameters are illustrative.

At 960 Hz, 0.12 m/s vertical impact gave 2.32 mm peak compression and 21.73 N peak total reaction. The 0.25 m/s case with 0.04 rad tilt and 0.3 m/s lateral motion generated 10.01 N m peak moment. A 1 m/s drop reached 7.07 mm compression, increasing to 7.35 mm at 1920 Hz. Step sensitivity prevents simply substituting this solver into the 120 Hz flight loop. The live mission retains the existing plane and pre-impulse rejection.

Reproduce both experiments from the repository root.

```sh
node_modules/.bin/tsc --skipLibCheck --target es2022 --module commonjs --outDir ../rig lib/landingGearStudy.ts lib/markerStudy.ts
node scripts/landing-perception-evidence.mjs ../rig
```

## Rendering and release gates

The previous five-second window could never contain four frames spaced two seconds apart. A second counter now handles four consecutive severe intervals at essential quality, resetting across visibility changes, recovery and unmatched gaps. Manual sessions remain outside this guard. Interruptions retain the partial outcome.

A 16-second 390 × 844 Chromium software-rendering trace recorded 39 frame events and 4198 ms of long-task excess. Disabling high-DPI multisampling yielded 21 events and 5536 ms during competing work. We retained multisampling. These observations cannot establish a controlled speed difference.

One local Lighthouse 12.8.2 run per surface on the retained runtime, Chromium 138, static export served without compression. Concurrent workload and software graphics limit comparability. Accessibility, best practices and SEO were 100 on all four. No production score is inferred.

| Surface | Performance | LCP ms | TBT ms |
|---|---:|---:|---:|
| Entry desktop | 58 | 1065 | 4738 |
| Entry mobile | 38 | 5604 | 17364 |
| Professional desktop | 98 | 1100 | 11 |
| Professional mobile | 63 | 5774 | 595 |

The automatic entry still blocks severely. Professional mobile LCP was the portrait. The uncompressed stylesheet transferred 207480 bytes and two JS chunks transferred 245219 and 204849 bytes. A controlled compressed deployment trace and separate GPU scheduling measurements are still needed. The repeated perfect-score gate is unmet.

## Ground replication and browser verification

[New seeds 9201–9205](evidence/2026-12-11/traction-holdout.csv) were evaluated on the same three maps, robust controller and 1500-tick deadline. All 45 runs completed with no blocked ticks. Mean localization RMSE was 0.04728, 0.04099 and 0.05962 m for friction 0.95, 0.35 and 0.15 respectively. This tests seed transfer only. On the preceding paired data the moderate-friction increase averaged 0.741 mm. Averaging the three map differences per seed and resampling the ten seed means with replacement 10000 times (Python Random seed 218) gave a descriptive percentile interval of −1.029 to +2.438 mm. The sign is uncertain. No retuning was justified from these samples.

The local suite passed 355 tests in 97 files. TypeScript, lint with 4096 MiB heap and static export passed. The export tested the runtime before the standalone rig was added. Nine routes at 360, 390, 768, 1024 and 1440 CSS pixels returned HTTP 200, one h1 and no document-width overflow in Chromium 138, Firefox 153 and WebKit 26.5 under reduced motion. These 135 smoke checks do not establish interactive mission completion, screen-reader support or physical-device performance.

Open release work includes production performance, real camera and estimator validation, distributed contact integration, autonomous frontier return, humanoid execution, end-to-end handoff and deployment verification. No CI thresholds changed.

WebKit reported two access-control errors for Next route data on /creative/ and /cv/ during rapid navigation. Repeating all 45 WebKit checks with network idle before moving to the next page produced no page errors. This suggests timing sensitivity and does not resolve rapid navigation. The production dependency audit reported four low-severity findings, none moderate or higher.
