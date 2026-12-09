# Robotics realism V3

## Implemented
- Four independent X-frame rotor states, bounded thrust allocation, motor lag and differential roll/pitch/yaw torque. Visual rotor RPM and phase follow physical states. Torque/inertia gains are illustrative, not calibrated motor/airframe specifications.
- Seedless deterministic smooth wind field, air-relative drag, a bounded near-ground lift correction, contact friction and a near-contact landing criterion. No live weather or CFD.
- Range-dependent LiDAR noise, range quantization (0.25 map units), missing returns excluded from the inverse sensor model, cumulative 4096-tick encoder quantization. Raw odometry and EKF consume the same measured encoder increments.
- Stabilized onboard view, contact shading under the ground robot, more frequent moving shadows on the normal GPU profile with existing adaptive quality controls.

Campus footprint, heights, facade layout, terrain, and 3D robot models are not changed.

## Standalone synthetic verification
- Six physical survey cases, three rounded-perimeter sizes and two guidance update rates: all complete, peak altitude below 6.11 scene units, peak speed below 7.91 scene units/s, touchdown target error below 0.013 scene units, final vertical gap below 0.003 scene units.
- Five full ground routes with nonideal sensors: all complete, no contact stops, one accepted revisit per run; mean online position RMSE approximately 0.037 m in the illustrative map scale.
- Three 60-second frontier simulations: observed fraction grew from about 15.5% to 64% with no contact stops.

These are isolated executions of the TypeScript algorithm bodies with type annotations removed, not a loaded campus/browser benchmark. Final CI, visual verification and actual GPU performance remain separate gates. The synthetic dynamics and sensor models are not hardware calibrated. This is not a photogrammetric digital twin or a full aerodynamic/contact solver.