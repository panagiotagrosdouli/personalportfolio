# V8 follow-up hotfix

The merged reliability branch failed type checking because its new test referenced RANGE without importing it. This commit corrects the import. The preceding run 48285481979 failed at Typecheck; deployment was skipped.

WebGL initialization failure now exposes a clearly labelled 2D SLAM fallback. A runtime context loss stops rendering and audio, clears controls, hides the stale canvas and allows the occupancy map to continue. Automatic tours can finish the text introduction without waiting for a humanoid frame that can never be rendered. The optional profile robot releases its renderer after a context-loss event while the local guide remains usable. Browser checks cover denied WebGL and synthetic context-loss events (event-handler regression, not evidence of physical GPU recovery).

No campus geometry, assets, materials, research data or flight dynamics changed. Final CI and browser checks remain mandatory before release.
