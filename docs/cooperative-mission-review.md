# Cooperative robotics story — review build

## Design
The initial hero includes a lightweight animated schematic greeting (no additional WebGL context, no modal, reduced-motion respected). The existing full 3D simulation remains explicitly launched. The public route set, historic narrative, thesis-only case study and CV are preserved.

## Data path
1. The UAV estimates its own pose and builds reconstructed range observations; the mini-map distinguishes the planned route, estimated marker and accumulated returns. The sensor image is the same downward camera readback already used for optical flow. On constrained renderers the actual optical image is sampled every 1.5 simulated seconds, while optical flow fusion is disabled; LiDAR mapping remains active.
2. Settled landing and rotor rundown gate the transfer of weak local prior cells. Ground LiDAR and wheel odometry refine the occupancy and estimated pose.
3. The frozen ground map selects a conservative candidate corridor or a hold. For a candidate, the start and goal are transformed with the existing local-map-to-scene function. The android receives the actual start and heading and its existing LIPM/IK gait travels the existing 0.54 m command. No hardware validation, survey-grade registration or full-body collision guarantee. A stationary greeting is the fallback when no observed-free candidate exists.

## Release gates
Run lint, typecheck, unit tests and the unmodified browser acceptance suite on the exact branch revision. Inspect actual screenshots, especially the new overlay on narrow displays and the new map-conditioned portrait camera. Verify that the UAV remains in-frame, no jump/collision gates regress, prior is nonempty, root start and heading agree with the selected corridor, and greeting follows the completed map. Measure wall time and mobile LCP; neither perfection nor a ten-second full campus survey is claimed. The short initial profile is available immediately, separately from the long simulation.

## Scope
No new public pages or unverified achievements. The previously merged optional forecasting example remains on Research; its extra homepage link is omitted to keep the hero concise. Independent device and hardware testing are still outstanding.
