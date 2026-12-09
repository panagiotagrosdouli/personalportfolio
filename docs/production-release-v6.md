# V6 production release candidate

## Public scope
The diploma thesis is the only public research case study. Independent project records remain in the source repository; their routes, public navigation and visible CV/guide references are excluded. Existing campus geometry, building footprint, terrain and physical layout are preserved.

## Changes
- Professional landing page by default, with explicit immersive simulation entry; reduced-motion summary and keyboard exit. Lazy simulation and companion loading, visibility-based resource disposal, adaptive rendering.
- Optional SSAO and portrait depth of field, retained HDR-style environment and shadows. These are real-time effects, not a photometrically validated digital twin; no full volumetric ray tracing or temporal motion blur. Humanoid animation has bounded joint motion and gaze/speech refinement, not a physically validated full-body balance controller.
- Live simulated flight telemetry and existing SLAM diagnostics. Values are simulation outputs, not real-world flight measurements.
- Thesis results transcribed from the author's experimental aggregate records; see thesis-aggregate-provenance.md. Separate controlled experiment, matched comparison, calibration and historical ablation protocols. No raw private datasets or company performance claims.
- Print-ready CV with downloadable PDF generated from the exported CV during CI. About includes public internship responsibilities.
- Canonical metadata, JSON-LD, sitemap, robots, share PNG; responsive image derivatives and lossless indexed mesh optimization retained.

## Release gate
The workflow runs type checking, lint, Vitest, static export, CV generation and PDF text/page checks, Chromium/Firefox/WebKit responsive smoke tests, Lighthouse lab audits and the existing full Chromium robotics/browser regression. Public routes and excluded project visibility are checked on the actual export. Artifacts include reports, screenshots and PDF preview. Publication is contingent on passing CI on the final revision. No field Core Web Vitals, physical-device Safari, real-hardware validation, LinkedIn cache verification or independent scientific replication is claimed. External contact endpoint responses are recorded separately because external providers may block automated requests.
