# Performance follow-up — 2026-12-15

Base: b5c1ecf1f5161c6bd96150e7498ee08605b9a368. Adapted the conservative hot-loop changes from open PR #263 to the newly merged flight implementation rather than merging its stale head. Also eliminates temporary per-ray line/color arrays while writing the same Float32 buffer values.

Preserved: ray order, range and noise arithmetic, sensor cadence and resolutions, pose estimation, contact gates, camera quality, default first-visit intro and release acceptance criteria. Expose readback, LiDAR and display CPU timings in the existing cooperative trace; label the 2× aerial / up-to-3× ground preview explicitly.

Previous measured browser audit (PR #274 initial head, run 49397478994): Lighthouse performance entry mobile 38, entry desktop 59, professional mobile 78, professional desktop 99. All three other categories 100 in all eight reports. Professional mobile LCP ~5.36 s; entry mobile TBT ~12 s. The separate browser failure was the outdated 3× narrative assertion, corrected before merge. These are historical measurements, not results from this candidate.

The changes reduce redundant operations but are not expected by themselves to resolve the dominant WebGL startup or mobile LCP bottlenecks. Exact-head tests and matched browser timings are required. No claim of FPS improvement or production readiness; no gate bypass.
