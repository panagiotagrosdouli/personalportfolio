# Automatic introduction responsiveness guard

The first-visit 3× introduction remains automatic when eligible. Reduced motion, data saving, deep links, the explicit portfolio bypass and user Skip are unchanged. Explicit quick preview, cinematic, engineering and cooperative launches are unaffected.

## Motivation
The previous startup grace interval did not solve the rendering bottleneck. PR #203's tested revision 641797104613f10ae8daf00014539d0c6389b18e (CI 48626693870) passed required functional audits but reported entry mobile Lighthouse performance 40/100 and TBT 70,326 ms in its CI lab. Professional-only mobile performance was 80/100 and TBT 26 ms. These are historical lab observations, not a paired causal performance study. A functional pass is not equivalent to attaining the Lighthouse performance target.

## Policy
The previous automatic fallback required eight slow frames and eight seconds of sustained slow rendering. The new bounded rolling guard acts only when the renderer has already reached its lowest adaptive quality. Over a five-second window it requires at least four frame intervals above 250 ms and at least 1,800 ms of cumulative interval excess above 50 ms, capping each interval contribution at 950 ms. Invalid or duplicate timestamps are ignored; visibility transitions reset the evidence. A single stall cannot cause an interruption. This is a conservative responsiveness heuristic, not a measurement of JavaScript long-task blocking or actual device capacity. A browser busy in a synchronous task cannot be interrupted until it yields.

When triggered, the existing explicit partial-introduction summary replaces the renderer, restores access to the professional site through Continue, and offers an explicit full-simulation restart. The interruption is journaled as partial, never mission success. The trade-off is that more constrained devices may see less of the automatic 3D introduction. A performance gain or improved completion rate is not asserted before new measurements.

## Validation
Four regression cases exercise sustained-load detection, isolated stalls and higher quality, stale/hidden measurements, and invalid or repeated timestamps. Keep all existing full mission, automatic entry/skip, deadline, WebGL fallback and browser checks unchanged. Compare entry and professional-only Lighthouse, TBT, LCP and functional evidence on the exact new revision. Real-device responsiveness and full 3D initialization latency are still unverified.
