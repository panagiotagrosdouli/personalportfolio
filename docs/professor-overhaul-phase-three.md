# Phase III — research validation, not release acceptance

Baseline: merged PR #196, commit c019ba15ca65b4e4450411fe7b19689178629db7. The baseline CI quality job passed; its browser job failed during automatic-to-lightweight introduction replacement, and deployment was skipped. The browser audit now locates the actual visible fallback dismissal control without removing the cleanup assertions.

## Ground experiment

Protocol frozen at d40db8abd9904c55c3a763d85d159e18bef2a608. Calibration seeds 901–903; evaluation seeds 3101–3120, paired across policies and reused across three geometries. Seven conditions, two policies, 25 s original horizon, plus separate 45 s low-traction sensitivity: 960 runs. All failures retained. Results locally executed from hash-verified numerical sources, Node 22.16.0 and TypeScript 5.8.3.

| Condition | Baseline RMSE m | Slip-aware RMSE m | Baseline / slip-aware completion |
|---|---:|---:|---|
| Nominal, 25 s | .0569 | .0507 | 60/60; 60/60 |
| Noisy LiDAR, 25 s | .0954 | .0694 | 60/60; 60/60 |
| Low traction, 25 s | .6163 | .2285 | 0/60; 0/60 |
| Low traction, 45 s | .6354 | .2406 | 0/60; 55/60 |

The new policy adds an idealized scalar noisy speed measurement, not an image-based estimator. Wheel disagreement affects process uncertainty and command damping; the assumed braking parameter is lower. The result is a system comparison with added sensor information, not an estimator-only ablation. Mean NEES remains high (low traction, 25 s: 9007.22 versus 436.48), so consistency and statistical calibration are not established. Initial pose error remains unresolved. Full speed dropout did not complete; a subsequent guard ensures fixed-route recovery cannot override zero commands after measurement loss. The 960-run dataset pertains to the frozen earlier snapshot. The final guard has a separate regression test.

## Prediction

640 locally executed synthetic trials, eight scenarios, 20 seeds, four policies. Irregular/noisy observations only, future reference held for evaluation. CP, CV, CA and uncertainty-inflated CV. The latter has zero conflicts but holds in every trial: it is not useful progress-making autonomy. Empirical pointwise coverage 92.5% is not a calibrated probability. No thesis-trained models or real-world collision claims.

## Other changes

Targeted simulated range scanning refreshes landing footprint cells; stale observations remain rejected. Contact, velocity, height, tilt and endpoint checks precede settled touchdown acceptance. Humanoid corridors are inflated by modeled uncertainty and actual rig ankle/stance reference error and sampled step coverage govern execution acceptance. Reduced-order gait is not full-body dynamics or a contact-force proof. RGB-D pixel-component fixtures isolate detector behavior, not general human recognition. Display buffer reuse reduces allocations; final renderer pass draw calls and triangles are exposed for subsequent measurement.

## Release blockers

Final CI, independent visual inspection, physical GPU timings, full cooperative mission, calibration of covariance, relocalization from incorrect initial pose, nontrivial prediction-aware navigation and actual person detection are not verified. Do not merge or deploy before approval and verified gates. No new professor-level score is asserted.
