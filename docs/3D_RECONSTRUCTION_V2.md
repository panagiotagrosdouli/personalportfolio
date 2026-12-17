# 3D Reconstruction V2 — tracking

**Provenance note.** This file did not exist in the repository (`main` or any remote branch) when this batch started, so there was no prior V2 milestone list to resume. It was created here, scoped to the two reconstruction areas already on `main`: `lib/depthReconstruction.ts` (depth back-projection) and the campus reconstruction evidence in `docs/campus-reconstruction.md`. Earlier completed work is not restated.

## Batch 1 — depth uncertainty and surface normals (done)

- `axialDepthSigma`: sigma_z = base + k·z² noise model. Default constants are illustrative simulation values, not a sensor datasheet.
- `backprojectedPointSigma`: first-order per-axis 1-sigma for each back-projected pixel from pose uncertainty, propagated depth noise (Jacobian a·t·u, −1, −t·v) and pixel quantisation. Pose, depth and pixel errors are assumed independent.
- `estimateDepthNormals` / `normalSlopeDegrees`: camera-facing unit normals from central differences of back-projected points in the existing north-aligned frame, with depth-discontinuity rejection so edges produce no normal.
- Tests (`tests/depthReconstruction.test.ts`): analytic plane fixtures recover 0° and 20° slopes to 3 decimals; discontinuities, NaN pixels and malformed input yield no normals.
- Existing `reconstructDownwardDepth` behaviour and its consumers are unchanged.

## Not done / next candidates

- Not yet wired into `CampusFlight.tsx` (normal-based point shading) or `landingAssessment.ts` (slope-aware landing). Needs a browser check of rendering cost before enabling.
- Voxel map still uses string keys; switching to numeric keys would break `tests/roboticsV2.test.ts` (`map.indices.has("0,0,0")`) and needs a benchmark first.
- Campus gaps from `campus-reconstruction.md` are unchanged: no metric registration of the official schematic, unresolved 2 vs 3 storey conflict, no photo-verified facades. No survey-grade or photogrammetric accuracy is claimed.
