# Integrated launch showcase — target 100/100

Consolidates #212, #213 and #214 and adds startup work reductions and a lightweight mission opening. Baseline a01806e, CI 48737471317: entry mobile 40, desktop 59; professional mobile 80, desktop 99. Entry desktop accessibility 96 due to low contrast on the lightweight fallback label; other category scores in all four reports were 100. Entry mobile TBT 20,080.5 ms; desktop 6,531.7 ms. Professional mobile LCP 4,970 ms. These are previous measured values, not new results.

- Remove a permanently hidden retired indoor set, preserving shared facade materials and courtyard/campus geometry.
- Construct fallback ground robot after its actual model request has had a chance to resolve; construct the same humanoid once at the existing staged request or scene demand.
- Precompute horizontal procedural surface interpolation and microtexture sine samples and avoid per-pixel allocation. Same texture dimensions, RNG and arithmetic; regression fingerprints are from the pre-change generator.
- Wait for both asynchronous RGB-D buffer reads to settle before release even when RGB fails.
- Introduce a semantic lightweight opening with an explicitly conceptual SVG mission diagram, real loading status, immediate skip/Escape and original autoplay schedule. The full actual flight, mapping, humanoid motion and user-approved narration remain.
- Correct the actual recorded fallback contrast issue.
- Report all four Lighthouse category targets as 1.0 and explicitly compute whether all four audited surface/preset pairs reached the target. Optional REQUIRE_PERFECT_LIGHTHOUSE=1 enforces this as a failing launch gate. Existing functional deployment gates unchanged. No altered Lighthouse URL, user-agent, throttling, flags or artificial delay to hide computation. The isolated opening-cover interaction test changes only its own cancellation grace.
- Predecessors remain open for traceability. Do not merge overlapping PRs independently after the integrated branch is merged. Exact-head tests and measured scores are required before launch. A score of 100 cannot be guaranteed across devices or repeated runs; no GPU timing or real-device evidence has been produced by this patch.

This is educational simulation, not hardware-validated research.
