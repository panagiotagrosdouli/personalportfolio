# Robotics experience modes

The homepage presentation runs the complete existing aerial survey and ground SLAM route at a nominal 3.5× simulation-time scale. It scales elapsed time passed to the existing simulation loops; it does not change the quadrotor's 120 Hz fixed integration step or the SLAM system's 60 Hz update step. Aerial LiDAR scan scheduling is based on simulated time so playback acceleration does not thin the scan stream relative to the simulated motion. The visible mode labels show the requested scale, while SLAM engineering telemetry reports simulated time, wall-clock time and their measured ratio.

The Robotics Lab also exposes the complete mission at 1× and a separate ground SLAM entry point at 1×. Both routes use the same deterministic mission definitions and sensor models as before. Completion still depends on the route and landing/map conditions; playback speed does not mark a mission complete or add observations.

These are illustrative browser simulations with synthetic sensors and simplified physical models. The speed factor is a presentation control, not a real-time guarantee: device load, worker processing and asset readiness can change wall-clock duration. The worker keeps one batch in flight. Main-thread fallback processes at most 15 physics/sensor steps per rendered frame and retains elapsed simulation time. It replays bounded worker history when possible; after the existing 12,000-step replay horizon, it explicitly reports that mapping restarted rather than retaining unbounded history.

The timescale identity check compares the same quadrotor state after equal accumulated simulation time under 1× and 3× frame schedules. It verifies deterministic integrator behavior, not browser frame rate, mobile performance or real-world vehicle dynamics.
