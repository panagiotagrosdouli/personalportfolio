# V7 — Final polish

- Separate the SLAM WebGL viewport and live occupancy map at desktop and mobile widths; no HUD map overlay on the robot. Actual WebGL canvas is resized to its reserved viewport and returns to fullscreen for the humanoid portrait.
- Closer robot framing, prior line-of-sight protection, physical-pose-driven robot display, scan-frame rays and measured hit markers. Only acquired hits receive amber markers. No geometry, buildings, school materials, route or SLAM estimator changed.
- Update scan buffers only for new scans; skip unused cinematic postprocessing while rendering mapping overlays. Invalidate shared-index aerial surfaces after voxel eviction.
- Smooth vertical humanoid gaze. Correct goal clicks in letterboxed map coordinates.
- Browser regression verifies the WebGL viewport does not overlap the map and checks observed LiDAR hits in addition to camera visibility. Unit regression covers voxel evictions.

This revision does not claim measured real-world robot fidelity, full-body dynamics, physically exact motion blur, or field Core Web Vitals. The existing V6 release gates are retained. The final visual appearance and GPU performance still require the browser audit and physical-device review.
