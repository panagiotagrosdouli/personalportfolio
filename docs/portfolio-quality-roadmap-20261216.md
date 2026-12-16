# Portfolio quality roadmap — phase 1 candidate

Baseline: main `cd9211d60f7d8a7165cf0f30208da9ac16325c0c`; [CI 49521159864](https://github.com/panagiotagrosdouli/personalportfolio/actions/runs/49521159864). Quality (lint, typecheck, 125 test files, static build), three numerical benchmark jobs, production dependency audit and functional browser audit passed. Production audit failed the mandatory repeated Lighthouse gate; deployment skipped. First-repeat entry mobile performance 38, desktop 59; mobile LCP 5408.6 ms and TBT 8363 ms. Other categories 100 on those entry reports. These are lab observations of the baseline, not this change or field metrics.

## Scope of this candidate

- Make the professional homepage the default entry; retain all mission choices and the guarded, shareable `?view=experience` introduction. No simulation algorithms, renderer quality, routes, credentials, or research content removed. The choice to stop unsolicited autoplay is a product behavior change, not an audit-specific switch.
- Preserve the original guarded preview lifecycle, partial outcomes, WebGL fallback and reduced-motion behavior in the explicit guided entry. Test ordinary default entry on desktop and mobile for absence of unsolicited 3D assets/overlays and availability of CV and launch controls.
- Preserve the strict 100/100 Lighthouse category requirement and existing lab budgets; expand repeated measurement to default entry, compatibility professional entry and guided preview (mobile and desktop, twice). The guided preview must still pass; no release bypass. TBT is a lab proxy, not measured INP.
- Update the visible mission copy and source documentation. No visual acceptance or improved scores claimed until the candidate's actual CI reports and screenshots are reviewed.

## Remaining work and acceptance

| Axis | Work and evidence required |
| --- | --- |
| UI/UX | Review real screenshots across both themes and five viewport sizes, preserve portrait, thesis, creative work and CV; owner design approval |
| Performance | Compare repeated per-entry Lighthouse and real-device startup, CPU/GPU timings, frame intervals, resource bytes and memory/cleanup; measure mobile LCP and INP in field where possible; optimize the renderer without reducing scientific sampling silently |
| UAV | Paired nominal/adverse flight runs with fixed seeds, free-flight jerk and contact metrics, landing error, sensor coverage and no false completion |
| UGV | Ground-truth vs estimated pose, ATE/RPE, NEES and uncertainty, occupancy, dynamic-obstacle clearance, route completion/holds under dropout and slip |
| Humanoid | Map-conditioned start/goal, LIPM/IK and support/contact diagnostics, stance error and clearance; no hardware claim |
| Cooperation | Actual authorization, UAV-to-UGV data lineage, exploration/return, verified humanoid execution; retain blocked and partial outcomes |
| Scientific evidence | Independent frozen evaluation, all failures retained, units/seed/revision recorded; no claim that simulated results are thesis or physical hardware results |
| Production | Exact-head CI, dependency/security audit, CV, metadata, accessibility, browser matrix, owner approval and verified deployed revision |

Status: candidate only; no merge or deployment. Local full build and real-device checks were not available during authoring. Do not mark any acceptance gate complete until actual evidence exists. No extra backend or libraries introduced.
