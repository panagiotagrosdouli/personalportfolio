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

## Batch 3 — offline campus asset, inspection harness, first real renders

- **Campus asset no longer needs the OSM API.** `public/media/duth-ece-footprint.geojson` (+ derived plan/axonometric SVG and `duth-ece-metrics.json`) is now versioned. It was RECOVERED, not re-downloaded: rebuilt from the `ECE north-up outline (meters)` line a GitHub Actions run printed (50 vertices, 1 mm rounding). Extents 89.50 x 137.42 m and perimeter 674.79 m reproduce exactly; area is 4180.68 vs the logged 4180.66 m2. OSM way 468190902, © OpenStreetMap contributors, ODbL; OSM version/timestamp were not logged. `python3 scripts/fetch-campus-footprint.py --local` regenerates the derivatives offline. The reference photo is a separate checksum-verified CC0 download and is unchanged.
- **Dev-only inspection harness**: `scripts/inspect-scenes.py` drives the production `CampusFlight` scene via a `window.__inspect` camera override (compiled out of production builds) and saves screenshots plus `renderer.info` counts. Rigs that mission staging keeps hidden are re-shown for inspection only. Views: campus-exterior, building-facade, facade-pedestrian, drone, turtlebot3, humanoid.
- Kerb/pavement now actually render (previous 3.5 m clearance suppressed them everywhere); wall plaster albedo lightened (0xe5e2d9 -> 0xf2efe6).

Defects seen in real software-GL screenshots (SwiftShader; no timing claims):
1. Plaster texture repeats about every 1 m, visibly tiled on facades. The same procedural map feeds the sensor pipeline, so a display-only texture split is needed before changing it.
2. Grass shows a regular small grid at distance.
3. TurtleBot3 (authored URDF meshes) renders in one beige-grey tone with a flat teal bar across the front; per-link materials are not differentiated (the URDF defines black/dark/grey). The loader applies a single fallback material when a visual has no material.
4. The UGV is displayed at 2.4x scale (root scale 2.40) for visibility; not a physical-size rendering.
5. Drone close-up: boxy body, translucent disc rotors. Not yet rebuilt.
6. iCub (licensed meshes) renders well; no defect noted at this distance.

## Batch 4 — drone V2, TurtleBot3 colour fix, ground tint

Verified with real software-GL (SwiftShader) screenshots from `scripts/inspect-scenes.py`; no GPU timing claims.

- **Drone V2** (`buildDrone`, `CampusFlight.tsx`): the extruded octagon and box parts are replaced by an ellipsoidal shell with a canopy, a capsule battery pack, tube carbon arms, motor bells with stator and accent ring, a nose gimbal (sphere, ring, lens), a GNSS mast and puck, and landing skids on struts. Rotor blades now have taper, bevel and a visual pitch twist. Unchanged on purpose: rotor groups, `rotor-blade` names, blur sweep, `rotorParts` state, the named `survey-sensor-housing`, the physical collision bounds and the airframe batching. The geometry is illustrative, not a specific commercial airframe. Counter `data-drone-detail="v2-smooth-shell-tube-arms-gimbal-skids"`.
- **TurtleBot3 colour defect fixed.** Cause: `linkMaterial` in `lib/icubModel.ts` built URDF `rgba` values as linear colours, so the URDF's 0.3 / 0.4 greys rendered washed-out beige. For `turtlebot3` they are now read as sRGB (as RViz/Gazebo display them). iCub is untouched. Result: dark plates and black wheels, matching the authored URDF materials. The teal bar is the licensed `r200.dae` camera mesh with its own material; it was left as authored.
- **Grass repetition reduced.** The 2 km ground plane is subdivided (100 x 100) and carries a low-frequency non-periodic tint in vertex colours, which breaks up the 4 m / 8 m tile grid at distance. Display-only; collision and sensors are unaffected. An earlier attempt using an `onBeforeCompile` albedo modulation compiled into the program but produced no visible change in the display pass; it was removed rather than left as dead code, and the cause was not established.
- iCub (licensed meshes) re-inspected: no defect, left as is.

Tests: 630/630 vitest, `tsc --noEmit` clean, eslint 0 errors on touched files.

**Still open from this batch:** facade plaster still tiles at about 1 m (the same procedural map feeds the sensor pipeline, so a display-only split is needed); rotors still read as translucent discs in the idle/ambient state; no interiors work yet; the UGV is still displayed at 2.4x.

## Not done / next candidates

- Not yet wired into `CampusFlight.tsx` (normal-based point shading) or `landingAssessment.ts` (slope-aware landing). Needs a browser check of rendering cost before enabling.
- Voxel map still uses string keys; switching to numeric keys would break `tests/roboticsV2.test.ts` (`map.indices.has("0,0,0")`) and needs a benchmark first.
- Campus gaps from `campus-reconstruction.md` are unchanged: no metric registration of the official schematic, unresolved 2 vs 3 storey conflict, no photo-verified facades. No survey-grade or photogrammetric accuracy is claimed.
- Priority 3 (interiors) and the rest of Priority 4 (cinematic grading, per-scene consistency) are not started; Priority 2 is done for the drone and TurtleBot3 colours (see Batch 4).
