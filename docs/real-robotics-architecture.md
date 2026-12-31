# Real robotics research platform: architecture and audit

Branch `research/real-robotics-platform`. This document separates what exists, what was
measured, and what is not yet possible in the authoring environment.

## Layers
1. **Research pipeline** (`robotics/`, Python, offline): loads trajectories, aligns (Umeyama SE3/Sim3), computes ATE, RPE, drift %, tracking gaps, bootstrap CI, writes a schema-validated `report.json` with dataset licence, seed, git SHA, software versions and SHA-256 of every input.
2. **Simulation pipeline**: not built. PX4/Gazebo/ROS are not available here; deferred.
3. **Evidence layer**: `robotics/datasets/manifest.json` (pinned checksums, licences), `public/research/*` (exported reports).
4. **Browser layer**: `/research/experiment` reads the exported JSON; no heavy computation in the browser. The static portfolio does not depend on Python/ROS.

## Scope labels (every output carries exactly one)
REAL RECORDED DATA · SIMULATOR-GENERATED DATA · ALGORITHM ESTIMATE · GROUND TRUTH · ILLUSTRATIVE VISUALIZATION.

## Audit of the existing portfolio
| Component | Status |
|---|---|
| `lib/portfolioSlam.ts`, `slamGraph`, `slamFusion`, `slamRegistration` | Educational 2D/synthetic SLAM; ILLUSTRATIVE. Reusable as UI scaffolding, not as evidence. |
| Drone physics sim, synthetic sensors, trajectory lab | SIMULATOR-GENERATED / synthetic; not physical validation. |
| `data/thesisResults.ts` | Aggregate thesis results only; claims limited to what that file and `docs/PORTFOLIO_EVIDENCE_PROVENANCE.md` support. |
| Campus / robot 3D models | Visual reconstruction; ILLUSTRATIVE (campus footprint is OSM-derived, ODbL). |

## What is REAL, ESTIMATED, SIMULATED, ILLUSTRATIVE in Phase 1
- REAL RECORDED DATA: TUM RGB-D fr2/desk and KITTI 00 recordings (not redistributed here except as derived metrics; fr2/desk trajectories are CC BY 4.0).
- GROUND TRUTH: mocap (fr2/desk) and GPS/IMU poses (KITTI).
- ALGORITHM ESTIMATE: ORB-family and S-PTAM-family trajectory files bundled in the open-source `evo` test data (commit `d50976eb…`). **Their producer configuration is undocumented and this repository did not run them.**
- SIMULATOR-GENERATED: none in Phase 1.
- ILLUSTRATIVE VISUALIZATION: all plots.

## Blockers (not worked around)
- TUM-VI raw data host is blocked from the sandbox, so the intended TUM-VI `room` + ORB-SLAM3 stereo-inertial run was **not executed**; flagged scripts live in `robotics/slam/orbslam3/`.
- No Docker daemon: the `Dockerfile` is untested.
- EuRoC licence could not be verified, so it is not used for redistribution.
- No uncertainty/covariance, map, loop-closure, latency, CPU or memory data exist for the evaluated files; the report says so rather than inventing them.

## Reproduce
```
cd robotics
./scripts/fetch_validation_data.sh   # pinned evo commit, checksum-verified
make test                            # 22 tests, incl. cross-validation against evo to 1e-6
make report                          # runs both experiments, exports to ../public/research
```
## Deferred
Phase 2 (PX4/Gazebo), 3 (multi-robot handoff), 4 (trajectory prediction), 5 (full integration) wait until a real SLAM backend run is reproduced.
