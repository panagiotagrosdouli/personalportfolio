# V8 reliability audit — targeted runtime fixes

Base: 24b87895001991b99a350c83add87bf57e7c3984. The V8 quality checks passed; the browser audit was still running when this branch was created. The audit is targeted, not a formal proof or a claim that every line or browser condition has been exhaustively tested.

Confirmed issues and corrections:
- Non-finite/huge optical-flow prediction could cause a nonterminating search; reject impossible predictions and invalid flow coordinates.
- Non-finite timestamps or inertial readings could poison navigation state; reject invalid IMU steps and ignore invalid optional sensor observations independently.
- Empty LiDAR scans were treated as a clear route by the speed limiter. Stop on missing data while preserving valid no-hit measurements. Sanitize manual drive commands; reject malformed maps and non-finite free-space values. The previous empty-scan assertion is deliberately replaced with the safer behavior, not weakened.
- Reset worker timeout epoch and clear held controls on visibility changes, ignore messages from retired workers, normalize letter keys. Do not steal Space from focused native buttons during drone control.
- Preserve physical robot yaw exactly during SLAM, clear stale displayed ray counts, guard offscreen optical flow and restore renderer state after capture.
- Wait for all partial URDF asset loads to settle before disposing the failed rig; dispose companion material textures as well.
- Reject nonfinite or absurd camera sightlines. Add regression tests for failure inputs.

No changes to campus geometry/materials, scientific results, project selection, or nominal flight coefficients. Browser and full numerical regressions must pass before merge.
