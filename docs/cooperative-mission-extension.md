# Bounded autonomous exploration extension

The existing full route benchmark is preserved, then the estimated map drives up to 12 additional simulated seconds of frontier exploration. A frontier is chosen by the existing reachability/information-gain planner. Replan on progress, contact or four simulated seconds. The mission ends on the budget or lack of an eligible reachable frontier, which is not proof of total coverage. The existing settling criterion gates the frozen handoff. No forced loop closure or new hardware claims. Verification of exact-head CI and screenshots is pending.

## Perception, experience modes and retained results
- Display planar range from the same synthetic camera rays alongside RGB and Sobel; this is a vertical replication of range, not 3D per-pixel depth. Remove the redundant sensor inset that obscured the occupancy grid.
- Offer 3x preview, 1x cinematic and 1x engineering with interactive diagnostics. Engineering mode deliberately requires visitor control rather than an automatic finale.
- Retain the completed map, decimated estimated trajectory, selected corridor, scan metrics and aerial evidence in React session memory after WebGL unmounts. No language model or persistent GPU scene; dismissal clears results. Reload/navigation away clears this in-memory session.
- The active humanoid remains the existing short corridor/hold and reduced-order LIPM/IK implementation. It is not a new long-horizon humanoid planner, head camera or full-body dynamics validation.
- Verification pending exact-head CI and screenshots; no fresh Lighthouse baseline or real-device evidence. No merge/deploy.

## UAV diagnostics
The current multi-channel noisy raycast now also produces a compact acquisition-order range raster with explicit miss cells. Estimated and diagnostic truth tracks are sampled from current simulation state and bounded to 1200 points each. Pose error and modeled 2-sigma position uncertainty are derived from the existing estimator. The downward image remains the actual existing optical-flow render. This is not a dense 3D depth camera or a hardware LiDAR calibration.

## Humanoid perception
A sampled head camera uses the neck pitch joint's actual world transform and authored visor orientation; the optical target is reused after flight. The body is excluded from its own image. Sparse rays intersect visible scene geometry at the same acquisition pose. Head attention tracks the virtual cinematic camera position only. The existing map corridor, fixed-distance gait and greeting acceptance remain unchanged. This is not human detection, dense depth, a full autonomous humanoid state machine or hardware validation.

## Audit contract
The original 14–25 simulated-second benchmark limit is preserved for the actual original route phase, with separate measured frontier and settling bounds. Collision, map freeze, greeting and existing screenshot assertions remain in place. The browser audit additionally requires the aerial range raster and humanoid camera readback, assistant results and navigation links. Exact-head results remain pending.
