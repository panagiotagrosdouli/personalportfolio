# Portfolio review — first implementation pass

## Findings and changes
- P1: First-visit automatic cinematic prevented direct academic reading; its duration depended on full mission completion. The homepage now loads normally and the visitor may explicitly choose the short preview, the full tour, or direct SLAM.
- P1: Short preview uses nominal 12 s aerial and 10 s ground wall-clock budgets including loading. These are separate excerpts, not a completed coupled mission. The independent ground preview starts without an aerial prior and uses actual simulation observations. No physics step, route, sensor model, thesis result or estimator is changed.
- P2: Project subpages highlight the Projects navigation category with aria-current location, while exact matches retain aria-current page.
- Existing browser audit now checks direct entry, short excerpt phases, teardown, full replay, and retains full-mission evidence checks.

## Verification and limits
The GitHub repository was read through its API; local clone failed because GitHub DNS resolution was unavailable in the execution environment. Installed Next.js documentation and project dependencies were therefore unavailable. No claim is made that lint, typecheck, unit tests, production build, real browsers, Core Web Vitals, or scientific benchmarks passed. The preview deadlines are nominal browser timer budgets, not guaranteed displayed animation durations; loading, slow hardware and background tab timer throttling may affect them. The 3D flight may not complete in the excerpt. Full research mode remains available for complete mission evidence. This is a scoped first pass, not an exhaustive professor-level audit. Full content, responsive/accessibility, scientific numerical validation, asset and security audits remain open.
