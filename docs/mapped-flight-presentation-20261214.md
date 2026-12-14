# Mapped flight presentation candidate — 2026-12-14

Based on main 90232ef2def1caefd3a8965fc81074a4514769c7. Adapted from the user-supplied Claude patch rather than importing its binary contact sheet or illustrative-only results as new evidence.

- Preserve the existing mapped perimeter, 7 m tangent radius, 13 m exterior bounds and actual launch/touchdown endpoints; sample quarter arcs at 15 degrees rather than 30 degrees. Independent cooperative planning retains its original waypoints and controls.
- Smooth the actual illustrative fallback while preserving its terminal airborne waypoint. No fallback touchdown claim.
- Interpolate the displayed non-cooperative autonomous drone between 60 Hz guidance ticks, after aerial sensor submissions. Check physical collision before interpolation and display collision afterward. Restore the exact pose and world matrices in a finally block before publishing solver quaternion, dispatching frame events, or advancing the next tick. Separate display telemetry. No manual/cooperative interpolation.
- Increase separation between Skip, controls and sensor strip; keep the desktop final card narrower and scrollable.
- New regression tests exercise mapped clearance and fixed-step completion, fallback endpoints, display spacing and restoration. Existing scientific, browser and release gates are unchanged.

Validation pending exact-head CI and mapped browser screenshots/recordings. No new measured speed, yaw, jitter, Lighthouse or physical-hardware claim. The uploaded patch's measurements were for its illustrative route, not this mapped revision. Do not treat the candidate as deployed before checks and production verification.
