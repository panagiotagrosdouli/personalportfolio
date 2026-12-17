# 3D Reconstruction V2 — implementation tracker

Baseline main: e721c452ef02e4a4ad2762fccc5751419e545ce3.

## Batch 1 — source availability, facade kit and mechanical display models
- [x] Pin the OSM-derived ECE footprint from the successful 16 December 2026 acquisition log (50 vertices, inverse projection to seven decimal degrees). Maximum residual against the published millimetre-rounded metric vertices: 0.0006681 m. This is a recovered snapshot, not an independently downloaded original OSM version. Attribution, original log link and the logged coordinates are retained. The source version and timestamp are unknown.
- [x] Generate geographic assets offline by default, using the checked-in snapshot. Explicit `--refresh` retrieves live data without overwriting the pinned snapshot. Photograph and optional terrain preparation are still separate network dependencies.
- [x] Shared facade geometry kit: layered glazing, projecting lintels and sills, side reveals, frames, transoms and corner returns. Integrated in the production cinematic scene; window kit reused in the campus-scale laboratory. The glass sits in a layered visual surround, not an actual opening through the simulated solid wall. Existing physical boundaries are unchanged.
- [x] Replace the campus-scale UAV and UGV box-only models with mechanical assemblies, tapered rotor blades, motor housings, landing supports, chassis plates, standoffs, camera/lidar details and instanced wheel treads. Preserve rotor/wheel pivots and numerical state bindings. These are synthetic visual assets, not hardware-validated models. Existing licensed cinematic models are not replaced.
- [x] Deduplicate disposal of shared laboratory geometries, materials and textures.
- [x] Add unit test files for architectural assemblies and robot pivots.
- [ ] Execute full tests and browser evidence on the exact branch head. The connector can commit source changes, but this local environment has no network clone access or Blender installation. No screenshot or performance improvement is claimed.

## Next implementation batches
1. Inspect actual browser screenshots, check geometric defects and rendering frame times; correct before promoting.
2. Campus ground surfaces, road edges, paving, terrain, planting and architectural reference comparison.
3. Main cinematic UAV/TurtleBot3/iCub geometry and materials, with existing licensed assets and transforms preserved.
4. Synthetic interiors and common collision-compatible obstacle descriptions.
5. Rendering, lighting and camera refinement, adaptive quality and resource budgets.
6. Full desktop/mobile visual and numerical regression evidence.

The existing portfolio, personal narrative and physics/SLAM/gait controllers are unchanged by this batch. The local Claude patch was not supplied; this is an independent implementation from main. Do not merge before reviewing validation. No paid tools or assets added.

## Batch 2 — exterior ground and synthetic interior finishes
- PR #321 merged. The pinned geography workflow and exact PR-head quality job (lint, typecheck, unit tests and build) and three fusion benchmarks succeeded; browser and product visual workflows remain in progress as of this batch.
- Add a metric 1.87 m pavement ribbon and contrasting road-edge strip beside the western access road, clipped to a conservative building-bound clearance. Flat display-only finishes; no new obstacle/sensor geometry. New tests cover scale, valid indices and rejected spans.
- Add a shared indoor architectural finish kit to the single-floor and connected multi-floor scenes: two-tone wall finishes, skirting, trim, room-specific flooring and corridor edges. The existing upper-floor solid obstruction receives equipment-storage face detail without changing its dimensions. Attach wall finishes to their parent wall so shortened cutaway views remain consistent. No freestanding furniture or unsupported door openings introduced.
- New tests check wall finish bounds, cutaway alignment and floor geometry.
- This is not a surveyed indoor floor plan and is not the final interior modeling milestone. Full furniture/rooms will require a shared fixture representation in the physical, sensor and renderer layers.
- Batch 2 tests/build/browser not yet executed on its exact head. No screenshots or performance measurements claimed.

## Batch 3 — cinematic robotics, furnished mapping and actual asset studio
- PR #322 merged. Exact PR-head quality (lint, typecheck, unit tests, build), security audit, three fusion benchmarks, ground diagnostics (nominal / low traction / noisy LiDAR), indoor, chained and aerial-entry reference workflows succeeded. Browser audit and product capture are not yet fully verified.
- Primary cinematic UAV: illustrative side ventilation, structural panels, camera bezel and motor fasteners inside the existing airframe envelope; same rotor pivots, sensor transforms and physics.
- Primary articulated android (not the iCub): actuator cap fasteners, panel vents and shell detail, unchanged joints, sole geometry and reduced-order gait. Licensed TurtleBot3 URDF materials now use link-specific surface response without changing source colors, mesh geometry or joint transforms.
- Campus laboratory robot batching now merges only compatible rigid pieces within individual pivots, retains instanced treads and skinned geometry, and handles both roots together so shared geometry is not prematurely disposed.
- Optional furnished indoor experiment (both synthetic floors): six conservative solid cabinets/workbenches; same rectangles in rendering, 2D LiDAR, occupancy evaluation and plant collision clearance. Existing default scenarios, continuation protocol, floor geometry and navigation controllers remain unchanged. The 16 mm visual face recess is within the conservative modeled footprint. These are illustrative solid-base units, not open tables or measured DUTH rooms.
- Added demand-rendered model inspection studio under the existing optional engineering modes. Uses actual campus laboratory UAV/UGV builders, primary articulated android, licensed TurtleBot3 and iCub reference loaders; separate neutral studio lighting and orbit/zoom, no fake motion. Does not inspect the primary cinematic UAV or full campus independently.
- Added five asset screenshots and draw/triangle count capture to the real browser evidence workflow. Corrected paired preview benchmark to launch the guided URL; native AA is the control and a browser-test-only no-AA override is the candidate. Corrected release checks to verify the compact homepage's actual professional links, thesis card, contact footer and visible reduced-motion launch controls. No numerical or Lighthouse release gates relaxed. The previously observed voxel-planning path failure remains a separate unresolved issue.
- Added regression tests for furnished plant range/clearance and fixture bounds, and preservation of instanced transforms during batching.
- Batch 3 changes are implemented, not yet validated on the exact new head. No new screenshot, FPS or successful mission result claimed.

## Still open
Full visual audit of campus and robot scenes, performance profiling with actual frame-time data, detailed reference-based facade/terrain/roof refinement, independent inspection of cinematic UAV, expanded interior furniture and multi-floor fixture-aware experiments, camera/lighting polish, full release audit (including unresolved voxel-planning issue), and deployment. No Blender-generated assets or photorealistic digital twin are claimed. No paid dependency added.

## Batch 4 — shared production scene studio and exterior lighting
- PR #323 merged. Exact PR-head quality job passed; remaining browser/reference workflow status not yet fully verified at the time of this update.
- Extracted the campus-scale exterior model into a single shared builder. Live metric mission and static inspection now use the same OSM-derived shell, layered windows and instanced facade assemblies. Added schematic grass, asphalt, western pavement, metric road paint, plinth and floor/roof bands. The solid building height remains 9 m; road finishes are visual only. The bounded ground extends to the metric world limits. The primary cinematic campus retains its distinct courtyard registration.
- Added outdoor HDR radiance to live campus-scale material lighting and campus studio reflection lighting. No new external textures, paid services or assets.
- Extracted the single-floor furnished mapping model into a shared cutaway builder, preserving its fixture heights and wall/collision contracts. The studio presents one furnished ground floor and an explicitly exploded two-floor composition; the latter is not a continuous vertical simulation.
- Extracted the exact primary cinematic airframe builder, including motor pivot hierarchy, materials and rigid batches, from CampusFlight without changing control, sensing or swept-envelope logic.
- The optional studio now exposes nine choices: two UAVs, campus-lab UGV, primary articulated android, licensed TurtleBot3 and iCub, mapped campus-scale exterior, furnished ground floor, and exploded two-floor view. Narrow-screen initial camera framing and architectural orbit/pan are supported. Campus fetch cancels on selection changes.
- Extended real browser evidence capture to all nine views; added tests for solid shell bounds, road placement, wall cutaway alignment, fixture heights and cinematic motor contract.
- Exact batch-4 typecheck, unit tests, real screenshots and performance evidence have not been executed in this session. No new FPS, photorealism, measured DUTH interior or deployment claim.

Next: inspect actual CI screenshots and frame timing; correct visual defects, refine the primary cinematic site's architecture and materials against source photos, and finish the full release audit (including the pre-existing voxel path failure). The scope remains an educational, browser-native reconstruction, not a measured digital twin.

## Batch 5 — evidence-driven cinematic materials and studio framing
- PR #324 merged; exact-head CI remains in progress. PR #323 aerial-entry, indoor, chained and ground diagnostics succeeded. Product visual evidence workflow for bfb2eb82 failed overall, but captured both real visitor-story screenshots and all five studio assets. Evidence: https://github.com/panagiotagrosdouli/personalportfolio/actions/runs/50007330280 (artifact 17094931038).
- Actual screenshots reviewed: studio models were framed too small; TurtleBot3 appeared washed out and iCub appeared very dark. Campus showed excessive mottling of plaster, road and grass. The mapped cinematic scene reported 240 window assemblies, 166 corner detail parts, adaptive-essential display; sampled frame intervals 850.0 ms desktop and 249.9 ms mobile. These are isolated software-CI samples, not average hardware FPS. Both paired mobile flight runs ended in partial-slow-renderer; no measured comparison or completed automatic mission is claimed.
- Added contrast-controlled display-only surface finish derived from existing generated maps (pale plaster, restrained asphalt and grass). Original RGB-D sensor texture arrays and materials are restored after presentation, and no collision or navigation geometry changes. Removed duplicate road control point if present.
- Studio framing fits projected bounding-box corners across aspect ratios instead of a fixed-distance camera. Lighting/exposure adjusted for the washed-out TurtleBot3 and dark iCub; licensed source material values and geometry unchanged.
- Corrected visual audit to require the approved collapsed Research technical notes instead of rejecting them; capture requires matching rendered asset ID. The preview benchmark now expects the actual 1.5x aerial playback contract, and nonfinite diagnostic samples become JSON null so failures are recorded without a serialization crash. Slow-renderer interruptions remain failures/incomplete evidence, not a passed mission.
- New tests cover texture nonmutation, contrast reduction and camera corner projection. Current branch build/tests and fresh screenshots are not yet verified. No paid dependencies.

Open: verify the changed appearance in a real browser, inspect all nine studio captures, resolve the slow-renderer bottleneck with measured profiling, verify the release audit and voxel planning, and continue detailed architectural modeling. No photorealism or measured digital twin claim.

## Batch 6 — simulation-first homepage
- PR #325 merged. Per portfolio owner's request, normal homepage URLs (including tracking parameters) now trigger the existing guarded live robotics simulation on the first visit per tab session. The explicit `?view=experience` URL remains supported.
- Direct `?view=portfolio`, unrecognized view values, deep-link anchors, reduced-motion and data-saving preferences bypass autoplay. Manual launch remains available. The session claim persists across reloads after Skip, avoiding repeated forced launches.
- Keep the existing cancellable loading state until the real first frame, then hand off to the live simulation; no decorative splash or forced completion. The existing slow-renderer and time-budget interruption safeguards remain active.
- Updated startup unit tests and desktop/mobile browser and product evidence tests to verify normal URL autoplay, professional bypass and dismissal/reload persistence. No quality thresholds changed.
- Exact-head CI and actual public deployment are not yet verified.

## Batch 7 — bounded automatic rendering, roof model and furnished world
- PR #326 merged (3157023f). PR #324 exact-head quality, security and three fusion jobs succeeded; full browser/production acceptance of the latest main remains unresolved.
- The previous architectural clarity policy forced native or higher raster sampling even at its essential tier. Added a first-visit-only display workload cap after measured load: 650,000 pixels (low) and 280,000 pixels (essential). Normal first-visit and explicitly launched/manual/research views retain the existing clarity floor. This intentionally trades automatic preview sharpness for responsiveness on overloaded devices. Optical render targets, controller timesteps and evidence acceptance are unchanged. The pixel budget is theoretical, not a measured FPS improvement.
- Added distance-based presentation-only LOD for nonphysical trim and foliage batches in the essential automatic tier. Visibility is restored after the synchronous display pass, including errors. No sensor/physics queries are made through this wrapper.
- Added instanced upper-roof panel seams clipped to the union of actual roof cells, preserving the courtyard and lower connector void. Shared metric exterior uses the same clipping method. All seam dimensions and material choices remain illustrative; no measured roof detail or new obstacle is claimed.
- Furnished multi-floor experiment: same fixture-aware plant on each floor and in the destination clearance check; default unfurnished and authorization-dependent baselines unchanged. Added equipped workbench geometry (monitors, keyboards, electronics) within the existing conservative planar footprint. Added opt-in synthetic physical layout inspection alongside the independent observed map. Ground truth remains evaluation-only, not planner input. Abstract vertical service is not real elevator/stair dynamics; no completed furnished mission is claimed.
- Corrected two laboratory visual propeller rotations to use the signed reaction-torque convention of the actual motor ordering, without altering motor dynamics.
- Added `scripts/blender/build_campus.py`: offline editable authoring reference and GLB export from pinned OSM geometry, source/scale/license manifest, Python-only `--check-only` mode. Recomputed the source geometry: 50 vertices, width 89.5029 m, length 137.4239 m, area 4180.6609 m². This checks the source in the connector environment, not the Blender exporter. Local Blender and repository clone access are unavailable; no .blend/GLB generated or imported into runtime.
- Added tests for automatic raster bounds, restoration of display LOD, roof gap clipping, furnished floor initialization and rotor direction. Existing fixture bounds tests also apply to equipped workbenches.
- Exact batch-7 build, tests, browser screenshots and performance evidence pending. No new FPS, photorealism, hardware validity or public deployment claim. No new paid dependencies.

Authoring command (local free Blender 4.x):
```bash
python3 scripts/blender/build_campus.py --check-only
blender --background --python scripts/blender/build_campus.py -- --output-dir artifacts/campus-authoring
```

Remaining Master Prompt requirements: run actual Blender export and validate assets before runtime integration; inspect all current browser captures and diagnose GPU/CPU bottlenecks; more reference-based facade/terrain modeling, robot LOD/mesh compression, cinematic transition and full gait validation, further interior room variety and physically supported inter-floor integration; complete end-to-end mission and release evidence (including pre-existing voxel path issue). Additional real campus reference measurements are needed for accurate digital-twin claims.

## Batch 8 — evidence-driven landscape, studio lighting, Blender validation and robot LOD candidates
- PR #327 merged at daf930c4. Product visual evidence workflows for #325 and #326 completed successfully overall, but their automatic-flight arms remained explicitly incomplete. Inspected the nine actual screenshots from #326: https://github.com/panagiotagrosdouli/personalportfolio/actions/runs/50010333652 (artifact 17096276586). Framing improved, but campus grass still showed a repeated pattern and models lacked convincing ground contact shadows. The iCub reference remains dark; no physical material calibration claimed.
- On #326 the paired AA and no-AA automatic flight attempts both ended in partial-slow-renderer. Last observed frame intervals were 1349.9 ms and 466.6 ms respectively; these are isolated software-CI observations, not representative FPS or a valid performance comparison. No complete sensor milestone or mission is claimed.
- Shared metric campus: low-contrast, larger grass tile, broad vertex-colour variation on unchanged flat ground, restrained road/plaster albedo and reduced bump amplitude. The studio now frames the building shell rather than the entire ground extent. All landscape finishes remain illustrative, with no change to physical plant geometry.
- Studio: fitted, static directional shadow map and receiver surfaces for ground contact. Still demand-rendered. Production simulation sensor frames are not affected.
- Deterministic upper-body arm/elbow counter-swing and terminal settle for the authored humanoid route, without modifying lower-body IK, LIPM knots, foot trajectories or collision acceptance. Added terminal-pose regression test and flat-ground colour test.
- Dedicated Blender authoring evidence workflow installs the free Blender package on Ubuntu runner, builds the editable .blend and GLB from the pinned footprint, imports the GLB and checks original shell vertices bidirectionally within 1 mm, then retains evidence artifacts. Includes separate candidate TurtleBot3 visual LOD generation: 45% decimation target, conservative normalized bounds and sampled bidirectional surface-error screening; rejection is recorded and no rejected derivative is exported. These are sample-based gates, not a certified Hausdorff bound. The original source URDF/STL and license remain unchanged. Candidate derivatives are NOT enabled in runtime; visual review and integration are outstanding.
- The current exact head has not yet been built or visually captured. The new Blender workflow is configured, not yet observed executing successfully. No new .blend/GLB outputs, triangle savings, FPS, complete simulation or deployment claim.
- Next: retrieve #327 performance evidence, run the Blender workflow, inspect actual output and new screenshots, resolve remaining slow-renderer and release issues, integrate only validated LODs, complete richer architectural/indoor reconstruction and cinematic motion. Accurate measured DUTH reconstruction still requires additional source measurements.
