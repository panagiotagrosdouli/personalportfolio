# Campus-scale mapping phase 1 — candidate

Parent: 6bca62f0fff61bdcc1f488328b399808e8139a0f (PR #288). At inspection its ground and product visual workflows passed, but CI quality failed on an unresolved @/data/portfolioJourney import in the newly added footer test (129 test files passed, one failed). The relative import is corrected here; exact-head results still required.

## Implemented
- A sparse 32×32 tile metric occupancy layer with configurable 0.05–1 m resolution, bounded allocation and coordinates across the existing campus scale. Scan integration uses measured endpoints, grid traversal, per-scan deduplication and occupied endpoint precedence. Stale/invalid or over-capacity inputs reject atomically. No aerial surface return is converted to ground-free evidence.
- A bounded, cardinal, inflated-footprint frontier path search, including a synthetic 100 m corridor regression. This is a geometric candidate; it is not yet a replacement for the live local SLAM estimator or its motion controller.
- The existing campus survey now draws the latest actual local SLAM posterior as a separate layer over the retained aerial observations. The launch-area registration is still explicitly schematic. The adapter replaces snapshots after scan changes so loop corrections and previous weak aerial priors are not counted again. This is a real data bridge for display/diagnostics, not a geographically calibrated fusion or a new handoff authorization.
- Six new regressions for sparse campus-scale positions, beam evidence, atomic rejection, corrected raster, long-range frontier and live adapter. No dependencies or physics thresholds changed.

## Remaining blockers and next steps
The ground vehicle still runs its original 10.8×6 m schematic world. The UAV local independent sortie and humanoid route budgets are unchanged. The new planner has no dynamic-obstacle or return-energy guarantee and is not activated for movement. Full-building motion needs one metric scene/collision/sensor geometry, scalable scan matching and pose-graph submaps, a calibrated/simulated common transform, return-aware exploration with observed-frontier coverage, and a route lifecycle with map versions and uncertainty. Humanoid navigation needs actual world-frame start and goal without teleportation. Do not equate the campus outline or aerial returns with measured ground traversability. Indoor plans are unverified.

Run the exact-head unit, typecheck, lint, build and browser/benchmark gates. Inspect live campus overlay at desktop and mobile. No measured improvement, full-building coverage, physical-hardware validation, or deployment claimed. No acceptance gate relaxed.
