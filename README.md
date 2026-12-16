# Panagiota Grosdouli — Academic & Engineering Portfolio

**Electrical & Computer Engineer · Integrated MEng · Democritus University of Thrace, 2026**

[Live portfolio](https://panagiotagrosdouli.github.io/personalportfolio/) · [Research](https://panagiotagrosdouli.github.io/personalportfolio/research/) · [CV](https://panagiotagrosdouli.github.io/personalportfolio/cv/)

## Research and engineering

The portfolio presents a completed diploma thesis on **Trajectory Prediction of Vulnerable Road Users at Smart Intersections for Road Safety and Autonomous Driving Applications**, computer vision internship experience at OZZIE Robotics, and research interests in robotic perception, prediction and autonomous decision-making.

The homepage opens directly to the professional profile and CV, without automatically loading the 3D simulation. Choose a mission from the homepage to launch or replay the complete experience. The shareable `?view=experience` URL retains the original guarded cinematic introduction once per tab session; it can be skipped, respects reduced motion and data saving, and has an honest partial fallback under sustained rendering load. The existing `?view=portfolio` direct-profile URL remains supported.

The optional campus experience connects synthetic aerial range observations, local LiDAR/odometry SLAM, occupancy-based motion assessment and a reduced-order humanoid gait. The mapped ECE footprint is a geographic reference; local geometry and registration are schematic. The browser mission is an illustrative computational simulation, not physical robot validation or a measured digital twin. It is distinct from the completed thesis.

## Interactive flight experiments

The original cinematic and cooperative modes remain available. Open Flight controls during the mapped aerial survey to select modeled wind/GNSS conditions, manual guidance with optional estimated-position hold, and the optional moving obstacle experiment. Within that experiment, enable 3D occupancy A* planning or motion tracking and prediction.

The existing Mission Control and minimap display recent computed values and plans; Mission Journal records decisions and numerical evidence. A hold, missing measurement or incomplete handoff is an experimental outcome, not proof of failure-free autonomy. The moving obstacle experiments are local non-cooperative tests and do not authorize a static aerial prior transfer.

## Project structure

| Location | Responsibility |
|---|---|
| `app/` | Nine public portfolio pages, metadata, accessible profile and printable CV |
| `data/publicProfile.ts`, `data/publicThesisSummary.ts` | Public identity and thesis facts |
| `data/publicRoutes.ts`, `data/publicNavigation.ts` | Approved routes and local navigation/search |
| `data/flightNarrative.ts` | Canonical personal narrative and mission explanations |
| `components/portfolio/` | Page components and on-demand Three.js experience |
| `lib/` | Numerical models, sensor simulation, estimation, navigation and gait |
| `public/` | Static media, licensed models, attribution and dataset context |
| `tests/`, `lib/*.test.ts` | Numerical, integrity and reliability tests |
| `scripts/`, `.github/workflows/` | Asset preparation, browser audits, PDF generation and deployment |

[Current technical architecture and evidence](docs/current-architecture.md) · [Asset and evidence provenance](docs/PORTFOLIO_EVIDENCE_PROVENANCE.md)

## Local development

Use Node.js 22, matching CI.

```bash
npm ci --legacy-peer-deps
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
```

The static export is produced in `out/`. See the GitHub Actions workflow for pinned asset preparation and Playwright/Lighthouse browser dependencies.

## Release verification

GitHub Actions runs lint, type checking, unit tests and a production build, then audits the static export across Chromium, Firefox and WebKit. It captures the five-viewport browser matrix and the rendered mission, generates the CV PDF and verifies the public revision after deployment. A successful older run does not establish that a newer revision has passed.

The `portfolio-browser-evidence` workflow artifact contains generated screenshots, video, telemetry and audit reports for the tested revision. Source documentation is not a substitute for these artifacts.

## Evidence and scope

Historical designs and experimental modules remain in the repository; they are not automatically public case studies. The diploma thesis is the only selected public research case study. Third-party assets retain their respective licenses and attributions. Simulated sensor records and schematic diagrams must not be presented as measured hardware data or thesis results.

## Interactive research example

The optional standalone trajectory laboratory at `/research/lab/` computes a constant-velocity baseline and ADE/FDE against generated reference motion. It is not trained thesis inference. See [review checklist](docs/research-experience-upgrade.md).

## Cooperative mission review

See [the cooperative robotics data path and acceptance gates](docs/cooperative-mission-review.md). The mission is a synthetic teaching simulation, distinct from completed academic work.
