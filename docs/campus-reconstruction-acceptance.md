# Campus reconstruction — engineering brief / implementation prompt

Act as a 3D architectural reconstruction engineer and real-time robotics graphics engineer. Work on the actual Three.js scene, not generated concept images. Preserve the existing portfolio, thesis presentation, controls and simulation stages. Do not merge or deploy without authorization.

## Evidence
- Official facilities: https://www.ee.duth.gr/en/the-department/facilities/
- Official study guide 2022–23: https://www.ee.duth.gr/wp-content/uploads/odigos-spoudon-2022-2023.pdf — PDF page 4 upper photo shows white opaque wall areas, horizontal grouped windows, narrow vertical glazing, raised enclosed connector with narrow vertical openings, thin columns, metal roof and marked parking. Lower photograph is the old city laboratories, NOT the Kimmeria site.
- Existing OSM footprint is plan evidence, not elevation evidence. Preserve coordinates and provenance. Do not infer exact window count or heights from plan data. The official facilities description calls both buildings two-storey; visible ground-level openings may reflect terrain/level conventions. Resolve this with measured elevations before claiming accuracy.

## Implementation prompt
1. Compare actual site photos and mapped outlines from multiple orientations. Build a facade-by-facade evidence matrix, count openings only where visible, distinguish observed from estimated.
2. Model opaque white plaster, discrete window groups with frames and sills, narrow vertical glazed elements, connector, supports, parking, entrances and terrain from evidence. Do not invent glass curtain walls, extra storeys, trees or rooftop equipment as observed facts.
3. Build a rigid quadcopter with four distinct motor pivots, matched counterrotation, credible blade geometry, camera and appropriate PBR materials. Keep collision envelopes independent of rotor phase and preserve manual and autonomous controls.
4. Eliminate coplanar geometry, depth flicker, duplicate animation loops, sudden LOD changes, camera jumps and layout shifts. Profile GPU and CPU separately. Use bounded simulation steps and smooth presentation.
5. Verify all existing tests, Chromium desktop/mobile tour, rendered trajectory and collision telemetry, screenshots and video. Compare against source photographs. Report frame time percentiles with hardware context. Never claim zero glitches or exact reconstruction solely because CI passes.
6. Keep draft until evidence gaps and observed defects are resolved; document blockers instead of fabricating details. A true surveyed digital twin requires measured dimensions and adequate imagery. No generated concept render counts as evidence.


### Connector photographic refinement
Official 2022–23 study guide, PDF page 4, upper photograph: https://www.ee.duth.gr/wp-content/uploads/odigos-spoudon-2022-2023.pdf . Direct visual review confirms a light blue-grey metal roof, continuous green edge trim, pale cladding and narrow vertically oriented framed windows. The lower photograph depicts the old city laboratories and is excluded. Roof and trim colors are visual approximations, not measured reflectance; profile sizes and window spacing are inferred. No additional collision geometry is claimed.
