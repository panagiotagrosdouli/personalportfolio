# Photo-based reconstruction workbench

The bundled architectural GLB is an authored hypothesis, not a reconstruction from camera images. This workbench is a separate, local pipeline for real Structure from Motion (SfM). No personal photographs are committed or sent to external services.

## Capture
Use original authorized photographs of the Kimmeria ECE campus, not screenshots of the simulation or AI-generated images. Walk around accessible exterior paths, take overlapping images at different positions (not only rotating in place), keep lighting and focal length consistent, and capture corners from both sides. Aim for roughly 70–80% overlap and at least three views of each visible feature. For planning, 60–150 images is a reasonable starting batch, not a guarantee of sufficient coverage. Take additional views where the bridge, windows or entrances are occluded. Avoid identifiable people, vehicle plates, reflections, and restricted areas. Keep originals and record independent measured control distances or coordinates if available; do not infer scale from EXIF alone.

## Local use (free COLMAP)
Install COLMAP from https://colmap.github.io/install.html and Python 3. No Blender, paid service or GPU is necessary for the sparse CPU step.
Keep private photo files in a folder outside the repository. Use a new empty output directory on every run:
```bash
python scripts/photogrammetry/reconstruct.py /path/to/photos /path/to/audit --audit-only
python scripts/photogrammetry/reconstruct.py /path/to/photos /path/to/sfm-results
```
The audit identifies image files and SHA-256 duplicates; it does not certify resolution, image quality, coverage or rights. The runner extracts and matches features on CPU, maps cameras and sparse points, records every connected reconstruction, selects the largest registered component (ties by point count), and exports its colored PLY. See logs and reconstruction-report.json for registration fraction, track length and reprojection error. Never assume a high registration fraction means correct geometry.

Open sparse.ply on /reconstruction with the file input. The viewer supports vertex-only binary little-endian PLY up to 20 MB and 1 million points. It does not interpret arbitrary coordinates as metres or align the point cloud with the architectural GLB. Keep the report and original images privately.

## Dense reconstruction and registration
COLMAP dense PatchMatch typically requires compatible CUDA hardware; the CPU sparse workbench does not run that stage. After inspecting registered camera poses and coverage, use the COLMAP dense pipeline or a compatible open-source MVS tool; preserve the camera calibration and reconstruction revision. Gaussian splatting is a distinct image-based representation and not a substitute for a validated collision mesh. Use independently measured control points to estimate a similarity registration and separate held-out points to evaluate its error before making metric claims. Neither dense reconstruction nor metric registration is demonstrated here.

Sources: https://colmap.github.io/cli.html ; https://colmap.github.io/tutorial.html .
