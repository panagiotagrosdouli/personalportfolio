# Synthetic indoor reference laboratory

This is a distinct, invented two-floor 24 × 18 m test building. No verified DUTH interior drawings were available. Do not interpret these rectangles as actual rooms, as a georegistered model, or as a physical survey. Floors are initialized separately; vertical access is not implemented.

The same immutable wall rectangles define analytic 2-D range returns, circular plant contact evaluation, and dashed display geometry. Each floor starts with a wholly unknown 0.25 m sparse occupancy layer. A 180-ray, 8 m ideal range sensor and exact initialized/updated pose feed this map; the planner receives only estimated-free cells (here ideal pose), geofence and budgets. Existing information-gain and known-return A* choose optional frontiers. Motion is a stop-at-cell kinematic reference, not measured wheel dynamics, real-time braking or indoor SLAM. The 0.48 m planning radius includes a fixed reference allowance beyond the 0.38 m modeled body. Plant collision enforcement is independent and never writes free space.

Coverage uses an independent 0.5 m reachable lattice. All holds, exceptions and incomplete outcomes remain in the exact-head numerical evidence. The UI offers separately initialized ground and upper floor experiments, pause/advance/reset, observed occupancy and JSON export. The panel is independent of the exterior physics clock; it has no three-dimensional or vertical connection to the exterior. No claim of complete coverage or test success until evidence is available.

Next scientific milestones: noisy wheel/IMU/LiDAR state estimation, actual loop closure and uncertainty, stairs/lift model with compatible platforms, shared 3-D rendering, and cross-floor registration. A real DUTH interior requires authoritative plans or survey.
