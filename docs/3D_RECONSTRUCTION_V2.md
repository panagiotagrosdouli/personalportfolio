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
