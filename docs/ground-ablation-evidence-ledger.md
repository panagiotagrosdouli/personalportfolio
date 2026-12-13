# Ground mission ablation evidence: fixed revision a5f81eb

Source: [exact-head ground run 49097125321](https://github.com/panagiotagrosdouli/personalportfolio/actions/runs/49097125321), three successful jobs. The selected trial-level fields below are retained in [ablation-a5f81eb-summary.json](./evidence/ground/ablation-a5f81eb-summary.json). The source is the JSON summary in the job logs, not the full traces. The captured prior is identified by its exact revision, source run/artifact and SHA-256 in the dataset. Reproduce descriptive analysis with `node scripts/analyze-ground-ablation.mjs`.

Design: 17 policies × 3 scenarios × 2 controller batch sizes × 2 prior conditions = 204 rows. There are only 12 matched conditions per policy. These are repeated simulation configurations, not independent samples of a pedestrian population; no p-values, safety certification or generalization to real robots. The unprotected arm is offline only. A frontier count or greater travel does not establish a successful return.

| Policy | Trials | Verified returns | Frontiers | Mean travel m | Mean true home error m | Conflict ticks | Plant blocked ticks | Outcomes |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| experimental-arc | 12 | 0 | 0 | 0.969 | 0.352 | 0 | 0 | return-stalled: 11; return-unreachable: 1 |
| experimental-braking-relative | 12 | 0 | 1 | 3.892 | 1.729 | 0 | 0 | return-stalled: 5; return-unreachable: 6; return-timeout: 1 |
| experimental-first-return | 12 | 0 | 5 | 4.177 | 2.731 | 0 | 0 | return-unreachable: 4; return-stalled: 8 |
| experimental-first-return-turn | 12 | 0 | 5 | 4.161 | 2.668 | 0 | 0 | return-unreachable: 4; return-stalled: 8 |
| experimental-first-return-turn-range | 12 | 0 | 8 | 9.388 | 2.300 | 0 | 0 | return-unreachable: 6; return-timeout: 6 |
| experimental-first-return-turn-range-active-scan | 12 | 0 | 4 | 12.053 | 2.274 | 0 | 0 | return-stalled: 8; return-timeout: 4 |
| experimental-first-return-turn-range-long | 12 | 0 | 8 | 13.731 | 2.246 | 0 | 0 | return-unreachable: 7; return-timeout: 5 |
| experimental-first-return-turn-range-reobserve | 12 | 0 | 8 | 13.734 | 2.248 | 0 | 0 | return-unreachable: 6; return-stalled: 1; return-timeout: 5 |
| experimental-first-return-turn-range-route | 12 | 0 | 8 | 8.869 | 2.310 | 0 | 0 | return-unreachable: 12 |
| experimental-first-return-turn-range-static | 12 | 0 | 6 | 7.386 | 2.208 | 0 | 0 | return-stalled: 10; return-timeout: 2 |
| experimental-goal-relative | 12 | 0 | 5 | 4.254 | 2.804 | 0 | 0 | return-unreachable: 4; return-stalled: 8 |
| experimental-goal-relative-turn | 12 | 0 | 0 | 3.268 | 0.577 | 0 | 0 | return-stalled: 4; return-unreachable: 7; return-timeout: 1 |
| experimental-recent-arc | 12 | 0 | 0 | 0.013 | 0.013 | 0 | 0 | return-stalled: 4; home-unexplored: 8 |
| experimental-reverse | 12 | 0 | 0 | 0.960 | 0.298 | 0 | 0 | return-stalled: 11; return-unreachable: 1 |
| experimental-stopping-window | 12 | 0 | 0 | 0.007 | 0.006 | 0 | 0 | home-unexplored: 9; return-stalled: 3 |
| uncertainty-cv | 12 | 0 | 0 | 0.006 | 0.006 | 0 | 0 | return-stalled: 4; home-unexplored: 8 |
| unprotected | 12 | 2 | 26 | 12.065 | 5.008 | 233 | 268 | return-unreachable: 9; returned: 3 |

The long-budget, reobservation, route-relative, static-clearance and adaptive-scan arms all failed to produce a verified return. Adaptive scanning increased mean travel relative to the static arm but reduced reached frontiers and did not improve mean true home error. No activation recommendation follows. The retained prior is a single captured raster, not an independent population. Ground truth is offline evaluation only. The study does not demonstrate a complete UAV–UGV–humanoid mission.

Decision: consolidate evidence before another control ablation; preserve failed cases and existing acceptance gates. This documentation branch contains no changes to simulation, renderer, or release acceptance.
