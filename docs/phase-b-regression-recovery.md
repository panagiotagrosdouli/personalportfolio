# Phase B — Robotics regression recovery (candidate; not released)

## Baseline and evidence

- Repository: `panagiotagrosdouli/personalportfolio`.
- Main baseline: `6238f48d02a0578cb3828a63bf44fedf3eb06d11` (merged #208).
- Main CI: [48639192205](https://github.com/panagiotagrosdouli/personalportfolio/actions/runs/48639192205), quality **PASS**, browser **FAIL**, deploy **SKIPPED**.
- Browser artifact: `portfolio-browser-evidence` / artifact `16456576811`.
- Baseline routes: 8, viewport widths: 320/390/768/1280/1440, page loads: 40.
- Browser failures: skip/replay timeout, missing accepted visual fusion in normal and accelerated tours, post-handoff desktop null dataset access, mobile missing WebGL canvas.

## Root-cause evidence: downward image overlap

The retained `cinematic-visual-observations.json` contains one accepted image-track set, **rejected for inconsistent velocity**. Its observed Z speed was 1.5377 m/s, versus 6.7206 m/s evaluation-only simulated truth. `accelerated-visual-observations.json` contains five image-track sets, all rejected; the measured Z speeds ranged from -1.8406 to 0.2507 m/s while evaluation-only simulated truth was ~6.72 m/s. No accepted visual fusion update occurred.

For the previously configured 80° vertical field of view, a 1.2 s inter-image interval at a speed of 6.72 m/s and 6 m axial height predicts about **76.9 px** of translation in a 96-px-high image, leaving only about 20% vertical overlap. That creates conditions for ambiguous repeated-texture correspondences and parallax. It is not scientifically defensible to increase the velocity-innovation acceptance threshold to admit those estimates.

This branch **proposes** a 120° simulated downward field of view while preserving 128 × 96 capture resolution, actual pixel-derived matching, RGB-D correspondence and conservative innovation rejection. At the same illustrative speed, interval and height, expected translation is ~37.2 px, retaining >50% vertical overlap. This is a geometric coverage change, **not an experimentally demonstrated localization improvement**. A wider field of view also reduces angular resolution and may introduce additional parallax; empirical testing is required.

The simulator does not use evaluation truth as an estimator update.

## Asynchronous worker and lifecycle

A previous vision worker response could clear the busy flag before checking whether its request was still active. The candidate corrects this ordering, invalidates a cleared request ID and prevents an old response from releasing a newer request's slot.

On replay, an older pending requestAnimationFrame focus-restoration callback could move focus after the new session was initiated. The candidate cancels stale callbacks. The retained mission journal appeared as a fixed bottom overlay, and screenshots show it obscuring the beginning of the mode selector on narrow viewports. It is now inline and remains dismissible/replayable.

These are scoped preventative lifecycle corrections; they do **not** by themselves establish that the previously observed WebGL crash or replay timeout has been fully resolved.

## Validation work / acceptance

- New tests for the actual wide-angle projection convention and expected image-overlap envelope.
- New tests for stale worker response filtering.
- New controlled paired image-derived fusion experiments with multiple deterministic texture/sensor seeds and differing velocities. They log both baseline and fused RMSE. These simulations are **not** rendered-campus measurements or hardware validation, and no RMSE improvement is asserted in advance.
- New regression coverage for journal replay without a floating mode-control overlay.
- Existing unit, lint, type, build and browser gates remain unchanged.

**Release gates:** the full browser audit must still demonstrate positive actual image-derived, innovation-accepted updates at both 1× and 3×, preserve mode cycling and Skip/Replay/WebGL fallback, and report paired baseline/fused RMSE. If any gate fails, retain the failure and the diagnostics in this document and do not merge. A browser pass alone cannot establish multi-seed performance improvement or scientific validity.

## Deployment and risk

The GitHub Actions workflow builds for GitHub Pages but the failed main run skipped the deployment job. A previous successful workflow `48635726536` also skipped its deploy and public verification steps because the head had moved. The deployed public commit is **not verified**.

No production, DNS, protection, secrets or main-branch change is authorized by this branch. This is a draft PR pending exact-head CI and review. Report any remaining failures honestly; do not merge or deploy without explicit approval.
