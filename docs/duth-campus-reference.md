# DUTH campus reconstruction: provenance and limitations

Official source: https://www.ee.duth.gr/en/the-department/facilities/

Official site plan: https://www.ee.duth.gr/wp-content/uploads/diataksi_ktiriwn_tmimatos.jpg

The Kimmeria department buildings are documented as two-storey buildings. The official diagram shows the broad northern mass of Building A and the southern mass of Building B with projecting wings. The procedural scene approximates these forms with rectangular volumes, using the existing collision and LiDAR geometry. The rotation, dimensions, window placement, materials, road alignment, landscaping, signs and flight path are illustrative and are not surveyed or verified. The indoor SLAM laboratory is synthetic, not a reconstruction of a specific DUTH room. No official image is redistributed. A faithful digital twin would require measured drawings or licensed photogrammetry and independent validation.

## Photographic references
- DUTH archive, Xanthi campus: https://www.archive.duth.gr/ (building infrastructure gallery). White façades, flat roofs, courtyards and covered walkways inform the visual treatment; the archive image is not verified to depict the exact ECE wing.
- ECE study guide 2010–11 cover: https://www.yumpu.com/xx/document/view/16564589/etepiko-teiko-new-tel2007-08- . Red columns and glazed entrance inform a procedural entrance approximation. Their exact placement is not verified.
No photograph is copied into the site. All geometry is original procedural geometry.

## Courtyard SLAM
The visitor-supplied photograph informs the courtyard scene: light paving, white facade, reddish facade accents, dark openings, and a tapered grass island. The scene uses an illustrative enclosed navigation area and simplified curb heights; it is not a measured model. SLAM rays and collision checks share the same planar segments. The route loops around the lawn; this is a simulated route, not a recorded experiment or validated loop-closure algorithm.

Official photographic source verified: https://www.ee.duth.gr/wp-content/uploads/Odigos-Spoudon-2010-2011.pdf (cover, p. 1), showing the white overhang, continuous upper glazing, orange-red cylindrical columns and glazed ground-level entrance. Official facilities page gives gross floor areas A 6606.43 m² and B 5119.71 m², not footprints. The procedural model is not metrically calibrated to these areas.

## Licensed aerial establishing photograph
https://commons.wikimedia.org/wiki/File:Democritus_University_of_Thrace_buildings_in_Xanthi.jpg
Gepsimos, 23 September 2026, CC0 1.0. The source description identifies the ECE building in the background on the right; the foreground includes other engineering departments. The actual photo is used as a short establishing view, not as a reconstructed mesh. It is loaded from Wikimedia Commons; the existing procedural flight remains independent if the network image is unavailable. The official archive photo showing the courtyard is a visual reference only; reuse permission has not been established.

## Reliable photo and navigation
The Pages and Chromium builds download the original licensed photograph into public/media/duth-campus-2026.jpg and verify the source-published SHA-1 before export. It is served from the same origin. A local development build may use the verified Commons URL as a fallback; a failed image must never cover the scene with a blank layer. The flight begins after the real image has loaded and been displayed for an establishing hold, or after a bounded load failure. The courtyard uses fixed 60 Hz dynamics and 7.5 Hz simulated LiDAR, conservative interpolated scan matching and an odometry-predicted controller. A full waypoint loop and settled velocities are required before the greeting. This is still a synthetic simulation, not a measured DUTH digital twin or a hardware validation.


## Verified geographic reference

The ECE complex is identified by [OpenStreetMap way 468190902](https://www.openstreetmap.org/way/468190902), with a representative mapped point of 41.13966 N, 24.91409 E. The production preparation script retrieves and validates the closed 50-vertex polygon directly from the OSM API. Its local equirectangular projection gives an east-west extent of 89.50 m, a north-south extent of 137.42 m, a polygon area of 4,180.66 m² and a perimeter of 674.79 m. These values describe that OSM polygon, not an independent survey, and are not the department's gross floor area. The projected plan and raw GeoJSON are generated at build time with ODbL attribution.

The OSM way is tagged `building:levels=3`. The [official facilities page](https://www.ee.duth.gr/en/the-department/facilities/) describes both A and B as two-storey buildings and reports gross floor areas of 6,606.43 m² for A and 5,119.71 m² for B. This source disagreement is unresolved; the interactive model uses an assumed 9 m extrusion for the separate footprint preview. Neither source verifies facade height, the floor count of every wing, or exact dimensions. Local flight coordinates are scene units and must not be interpreted as georeferenced measurements.

## Entrance-to-robot continuity and evidence requirements
Scope: ECE buildings A and B at Kimmeria only, not the downtown prefabricated campus or Civil Engineering. The department wiki (https://www.deece.edu.gr/wiki/Εγκαταστάσεις_Τμήματος) describes east and west entrances on both buildings, an additional southern cafeteria entrance on A, and a covered ground-level connection, elevated corridor and underground connection on the west side. It does not establish exact dimensions or gate coordinates. Official facilities and access: https://www.ee.duth.gr/en/the-department/facilities/ and https://www.ee.duth.gr/en/contact/access/ . The licensed aerial establishing photograph includes other departments and is context only, not an exclusive ECE facade reference. Do not depict the downtown gate as the Kimmeria gate. The source-derived footprint preview uses the retrieved polygon and an assumed 9 m extrusion; it is separate from the simulated flight and courtyard. Ground-level photographs of all front, rear and side elevations, measured roof geometry and a metrically registered site plan were not available in this review. Facade textures, exact entrances, roof details and courtyard topology therefore remain unverified; do not claim a complete replica.
