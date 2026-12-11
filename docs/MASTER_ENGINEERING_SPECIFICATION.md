# Robotics portfolio engineering specification

Maintain this alongside [the architecture](current-architecture.md) and [the measured acceptance record](engineering-validation-20261211.md). Issue #210 tracks the broader investigation. These gates describe a simulated portfolio. They do not certify hardware.

## Runtime contracts

- ExperienceController owns automatic entry, reduced motion, data saving, skip and session state. Keep the professional path accessible directly and retain automatic cinematic entry for eligible visitors.
- CampusFlight samples the survey controller at 60 Hz. The rigid-body solver advances at 120 Hz. Clear fractional time on pause or manual transitions. Record pre-contact state before applying the ground impulse. Rendering and camera filters must never drive truth or estimates.
- Each async sensor result belongs to its capture pose, timestamp and generation. Reject stale, duplicate and invalid measurements. Require fresh coverage of the selected footprint. Keep estimated maps separate from simulator truth.
- The ground controller uses estimated odometry and range limits. Only the plant receives friction. Report exploration, return, humanoid planning and execution separately. Require a verified handoff before recording cooperative success.

## Acceptance and outstanding work, in priority order

1. **P0 launch** — Require all four Lighthouse categories at 100 on entry and professional views, mobile and desktop, twice. Investigate long tasks during scene startup, GPU readback and sustained drawing using a production trace. Preserve automatic entry, skip and the actual simulation. No release while the gate fails.
2. **P0 mission integrity** — Require finite contact evidence, position within 0.10 m horizontally and 0.003 m vertically of the landing plane, tilt ≤7°, positive support and incoming and outgoing speeds ≤0.25 m/s. Preserve invalid outcomes through settlement. Validate disturbed flights and verify actual motor rundown before claiming realistic shutdown. Add distributed gear contacts and convergence tests for penetration and force.
3. **P1 dynamics and navigation** — Require identical 600 control ticks and terminal state under the tested 10 s frame schedules. Keep all 18 paired flight cases and report saturation, drift and disturbance recovery separately. Require all 90 fixed-route traction cases within 1500 ticks with zero blocked steps. Evaluate unseen seeds, dropouts, frontier coverage and return independently.
4. **P1 perception and cooperation** — Track camera precision/recall, localization RMSE, NEES and NIS by condition. Require zero unauthorized transfers under sensor loss. Validate timestamp alignment, map overlap, route clearance, stance slip, joint limits and endpoint errors on recorded missions. Do not equate planning with execution.
5. **P1 release and UX** — Require lint, types, unit and integration suites, production build, security and research jobs. Test every route in Chromium, Firefox and WebKit at the five CI viewports. Require keyboard access, focus recovery, no horizontal overflow and reversible motion controls. Review scene continuity manually. Verify deployed revision, metadata, CV and assets after authorized release.
