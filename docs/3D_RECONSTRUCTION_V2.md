# 3D Reconstruction V2 — tracking

**Provenance note.** This file did not exist in the repository (`main` or any remote branch) when this batch started, so there was no prior V2 milestone list to resume. It was created here, scoped to the two reconstruction areas already on `main`: `lib/depthReconstruction.ts` (depth back-projection) and the campus reconstruction evidence in `docs/campus-reconstruction.md`. Earlier completed work is not restated.

## Batch 1 — depth uncertainty and surface normals (done)

- `axialDepthSigma`: sigma_z = base + k·z² noise model. Default constants are illustrative simulation values, not a sensor datasheet.
- `backprojectedPointSigma`: first-order per-axis 1-sigma for each back-projected pixel from pose uncertainty, propagated depth noise (Jacobian a·t·u, −1, −t·v) and pixel quantisation. Pose, depth and pixel errors are assumed independent.
- `estimateDepthNormals` / `normalSlopeDegrees`: camera-facing unit normals from central differences of back-projected points in the existing north-aligned frame, with depth-discontinuity rejection so edges produce no normal.
- Tests (`tests/depthReconstruction.test.ts`): analytic plane fixtures recover 0° and 20° slopes to 3 decimals; discontinuities, NaN pixels and malformed input yield no normals.
- Existing `reconstructDownwardDepth` behaviour and its consumers are unchanged.

## Batch 2 — Campus Exterior V2 (code done, visual check outstanding)

Existing before this batch (not repeated): instanced recessed windows, frames, sills, glazing with environment reflections, stair cores, entrance canopy and terracotta columns, road paint, parking strip, trees, procedural sky radiance (PMREM), ACES tone mapping, PCF soft shadow, procedural surface maps.

Added (`lib/campusExteriorV2.ts`, wired in `components/portfolio/CampusFlight.tsx`):
- Corner pilasters (quoins) and rainwater downpipes, only where the mapped outline turns >= 28 degrees, between the plinth and eaves bands to avoid coplanar faces.
- A projecting lintel over every window bay.
- Kerb (0.22 m wide, 0.14 m high) and pavement (1.9 m) on the building side of the access road, stopping 3.5 m before the mapped buildings. Display-only: not obstacles, not sensor surfaces.
- All facade parts go through the existing spatial instanced batches (no new per-mesh draw calls); counter `data-facade-exterior-v2-details`, `data-road-kerb-samples`.
- 7 new unit tests (turn angle, corner placement and height bands, lintel proportions, profile sweep validity, sidewalk clearance).

Verified-vs-synthetic: plan outline = OSM way 468190902 (mapped). Quoins, lintels, downpipes, kerb, pavement and all dimensions are synthetic and unmeasured.

**Outstanding visual check.** The mapped-campus code path needs `public/media/duth-ece-footprint.geojson`, fetched from api.openstreetmap.org at build time. That host was blocked in the authoring environment, so the mapped scene could not be rendered and none of the Batch 2 geometry has been seen. A headless-Chrome run only showed the existing fallback box buildings. Run `npm run assets:campus && npm run dev`, open the experience, and inspect facades, corners, kerb and pavement. No screenshots or frame-time numbers are claimed.

## Not done / next candidates

- Not yet wired into `CampusFlight.tsx` (normal-based point shading) or `landingAssessment.ts` (slope-aware landing). Needs a browser check of rendering cost before enabling.
- Voxel map still uses string keys; switching to numeric keys would break `tests/roboticsV2.test.ts` (`map.indices.has("0,0,0")`) and needs a benchmark first.
- Campus gaps from `campus-reconstruction.md` are unchanged: no metric registration of the official schematic, unresolved 2 vs 3 storey conflict, no photo-verified facades. No survey-grade or photogrammetric accuracy is claimed.
- Priority 2 (drone, TurtleBot3, iCub models), Priority 3 (interiors) and the rest of Priority 4 (cinematic grading, per-scene consistency) are not started.
