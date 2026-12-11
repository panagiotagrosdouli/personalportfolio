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

## Follow-up: enforce the launch target and reduce exact range-query work

The integration branch now requires four distinct entry/professional × mobile/desktop Lighthouse reports with all four categories exactly 1.0 and LCP, CLS and TBT within the existing budgets. Missing, duplicate, nonfinite or imperfect reports fail the release step; browser evidence still runs under the existing failure collection condition. Production main remains unchanged until merge. The target is not a guarantee of universal device performance.

The static sensor ray query uses padded world-space bounds only as a conservative broad phase; exact Three.js triangle intersections, original object order and existing range/estimator gates remain. Tests compare all hit distances, IDs, face IDs and instance IDs against the original raycaster on a controlled fixture and exercise custom raycast bypass. Per-scan candidate and potential-test counts are exported to the canvas dataset. No measured speedup is asserted before CI. The pre-change and optimized texture arithmetic were compared independently for 2,359,296 bytes with zero differences; full integration tests remain required.
