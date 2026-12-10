# Phase IV: evidence, corrections and open acceptance gates

Baseline: merged #197 (c52a49a). Independent visual inspection used GitHub artifact 16425659320, TESTED_COMMIT c019ba1, not the current branch. It shows the full prior cinematic benchmark and actual desktop/mobile pages; the humanoid had weak ground-contact cues and the mobile sensor stack required scrolling. A presentation-only ground shadow and compact scroll hint were added. The portrait now precedes replay controls on mobile. No new Lighthouse score or rendered screenshot is asserted.

## Prediction: 640 executed trials
Numerical sources at 3936e48; Git blobs b9054ea88b4f1cc12eb3e19e5c428b3479ff8130 and cc92e5ec4ef60a76441e892f2e0b97497205d1df verified against local compilation (Node 22.16.0, TypeScript 5.8.3). Twenty paired seeds 6101–6120, eight synthetic conditions, four forecast models, shared acceleration-limited closed-loop policy, 0.25 s control, 1.5 s lookahead, braking tail and 8 s maximum. Future reference is evaluation-only.

| Forecast | Goal without sampled conflict /160 | Conflicts /160 | Mean progress m | ADE m |
|---|---:|---:|---:|---:|
| Position | 83 | 77 | 3.102 | 1.352 |
| Velocity | 128 | 32 | 3.022 | .362 |
| Acceleration | 119 | 41 | 3.082 | .484 |
| Uncertainty CV | 141 | 5 | 2.821 | .358 |

All policies use the new controller; comparison to the previous one-shot 3 s protocol is not a matched comparison. Five conflicts still occur; empirical coverage about .703 is not calibrated. Piecewise linear collision interpolation approximates the acceleration-limited trajectory, and there is no real-world safety proof. Full study runs in a worker in the Research page and exports CSV/JSON.

## Relocalization and EKF
An independent prior assembled from known synthetic survey stations is used for bounded correlative search; an empty or ambiguous reference triggers hold without integrating the current scan. A clean fixture corrected initial (112,372,-1.08) to (102,382,-1.20), with evaluation truth (100,380,-1.20). The current aerial weak-free prior is NOT equivalent to this independent occupied reference and the production cooperative mission does not claim global relocalization.

The optional mapped process covariance is G diag(var_d,var_turn) G^T; analytic input Jacobian agreed with central differences to 4.92e-11. Covariance intersection with weight .5 does not halve identical input covariance. Formal consistency requires conservative input estimates, which have not been established. Map measurements and historical graph corrections remain correlated; no chi-square calibration claim.

Executed 72 trials, first two predetermined seeds 7101–7102 of the 360-run protocol, three geometries, three conditions, four ablations (same added speed sensor for all). Snapshot 5c7bb1b. Low traction: baseline RMSE .21852 m / NEES 378.73, mapped-Q only .22171 / 797.84, CI only .13128 / 21.98, both .12658 / 18.41. All low-traction trials 0/6 completion per variant at 25 s. Nominal 6/6 for each. Initial pose offset with independent surveyed reference 6/6 for each; this is not evidence that an unanchored SLAM system recovers absolute pose. Full 360-run local attempt timed out; do not report those trials as completed. No automatic selection of the best variant based on the evaluation data.

## RGB-D
180 exact numerical fixture trials at markerPixels blob b7ca637 and markerStudy c3a5dda. TP 60, FN 100 (physically present), FP 0, TN 20. Precision 100%, recall 37.5% for all present, 100% among the 60 predefined detectable fixtures. Clear mean position error .00462 m; partial occlusion .14431 m. Not a real or rendered camera dataset; no general person detector.

## Mission and rendering
Journal records ordered aerial, ground and humanoid outcomes with wall timestamps and available simulation timestamps; missing timestamps are null. Retains eight finished or partial records in the current page; exports JSON. No server or permanent storage. Cooperative greeting withheld until sampled route evidence meets existing execution tolerances. The old cinematic benchmark remains separate.
Accelerated raster budget reduced, multisampling/postprocessing disabled for accelerated mode, display RGB readbacks wall-rate limited, optical flow omitted in accelerated mode only, shadow updates staggered. Full-speed research mode retains its prior sampling. These are engineering changes, not a measured performance gain.

## Reproduce
```sh
npx tsc --strict --skipLibCheck --target es2022 --module commonjs --outDir /tmp/pg-phase-four lib/phaseFourBenchmark.ts lib/recedingPrediction.ts lib/markerStudy.ts
node scripts/phase-four-evidence.mjs /tmp/pg-phase-four evidence subset
# omit subset to run the full 360 ground trials
```

## Acceptance
No release approval: exact final CI, visual verification of the new branch, physical GPU timings, full cooperative mission, fully calibrated covariance, additional person model, actual full-body dynamics, complete 360-run ground study and performance targets remain unverified. Keep original results and all failures. No score increase is asserted merely because new code exists.
