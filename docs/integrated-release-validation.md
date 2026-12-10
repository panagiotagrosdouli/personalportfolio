# Integrated release evidence and acceptance gates

This draft combines the latest cumulative robotics development head (#205, 38a23dc85be680f25a9825e48972d8c20a58801c), the automatic responsiveness guard (#206, bfae5215daa8329bcc2280a15d82e0161a3ab718), and the main revision 282e4abd94cffd6b19ffac1164c3368ae6ddb975. The main revision includes the professional portfolio and sharp rendering changes. Four overlapping files were reconciled using exact localized main edits applied to the cumulative robotics version: CampusFlight, global CSS, browser audit and release audit. The original source branches are retained, and this merge commit exists only on the integrated development branch.

## Acceptance criteria

| Area | Evidence required | Current claim |
| --- | --- | --- |
| Display | Actual canvas raster dimensions, no fog or defocus, desktop and high-DPI mobile captures | Implementation integrated, combined browser evidence pending |
| Flight | Recorded dynamics, contact, route tracking, jerk and energy | Simulated model, not hardware |
| Vision and fusion | Positive accepted real image-derived updates in 1x and 3x; report rejected observations; compare identical sensor-only baseline | Known-orientation reduced-order estimator, not full VIO |
| Exploration | Reached inspection goals selected from observed surfaces | Combined browser gate pending |
| Transfer | Registered weak prior and provenance, unknown regions, measured matching counts | Schematic launch registration, not surveyed alignment |
| Ground SLAM and navigation | Estimated-frame mapping, recorded errors, observed frontier return, matched pedestrian-policy trials | Simulated measurements |
| Humanoid | Map-derived route, sampled gait execution, repeated head RGB-D marker observations and bounded prediction | Marker tracking and reduced-order gait, not general human detection or contact-validated dynamics |
| Mission completion | Full cooperative handoff and execution with recorded outcomes | Not established by an isolated inspection gate or a cinematic run |
| Performance | Actual Lighthouse and rendering results; preserve display clarity; distinguish target gaps from functional gates | Targets not yet achieved |
| Release | Exact combined quality and browser jobs; successful main build and public revision verification | Draft; no deployment claim |

## Recorded engineering metrics

The retained mission result now stores the same-sensor baseline and vision-assisted localization comparison, processed and matched image pairs, and rejection counts. The post-mission results panel offers a structured metric table and CSV alongside the versioned JSON. Null or nonfinite metrics remain unavailable rather than becoming false zero errors. Export includes exploration outcomes, map provenance, dynamic pedestrian observations, and gait execution when present. It does not claim that all those stages ran in every mode.

The full combined release has not yet been executed in CI at the time of this document. Prior independent passes do not certify the combination. Preserve failed experiments and report remaining gaps before release. Do not merge the older overlapping PRs independently after the integrated branch is validated. No changes are made to the approved thesis-only public case-study scope.
