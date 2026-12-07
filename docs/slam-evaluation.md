# Reproducible courtyard SLAM evaluation

Run `npm test -- tests/slamBenchmark.test.ts` to print the benchmark records.

- Three deterministic seeds: 2026–2028.
- Range noise sigma: 0, 1.2 and 3 simulation units.
- Loop registration enabled and disabled; 960 fixed simulation ticks per run (16 seconds, 120 scans).
- Online translation RMSE in scene metres, heading RMSE in degrees and adjacent-scan relative pose error, all in the known initial frame. No fitted alignment.
- Raw odometry integrates the same biased increments as the estimator before scan correction.
- Occupancy IoU compares cells with positive log-odds above 0.7 against an ideal noiseless scan map integrated at true poses along each run. Restrict evaluation to reference-observed cells (absolute log-odds at least 0.2); report observed cell count.
- This is a trajectory-conditioned synthetic sensor-map reference, not a surveyed physical occupancy ground truth. Unknown reference regions are excluded.
- Closed-loop navigation may follow different physical trajectories in the two modes; the comparison is paired by random seed and noise level, not an identical prerecorded sensor stream.
- No superiority assertion; report measured values, including unsuccessful registration or blocked motion.
- Existing loop correction is a bounded linear endpoint correction, not a general nonlinear pose graph optimizer.

Results must come from the test execution, not assumed or fabricated. These benchmarks do not establish physical-world accuracy.
