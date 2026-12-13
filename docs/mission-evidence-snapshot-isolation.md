# Retained mission evidence isolation

Base: bb2ac33d0a938f702f64521afca421ec1db4177b. Scope: educational simulated mission result export only.

## Defect and change

The previous retention function copied occupancy arrays and selected shallow records, but kept live nested references to registered aerial observations, registration and accounting records, flight telemetry, and other nested metrics. A post-capture mutation could change a previously retained scientific record. Retain the entire plain-data result graph with the platform structured clone algorithm, after the existing bounded trajectory selection. Native numeric arrays, nonfinite diagnostic values before JSON export, field names, frame metadata, and the export schema are preserved. This detaches the result from the live input; consumers can still mutate their own copy. No controller, mission authorization, physics, playback speed, rendering, safety criteria, or deployment gates change.

## Validation

Regression tests exercise a report produced by the actual registered aerial map implementation, mutation after retention, independent snapshots, and typed numeric array and JSON semantics. The full typecheck, unit suite, browser and release results must be checked for the exact PR head. No completed mission, performance improvement, hardware validation, or release acceptance is claimed.
