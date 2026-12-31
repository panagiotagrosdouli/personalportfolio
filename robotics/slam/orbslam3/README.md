# ORB-SLAM3 on TUM-VI `room` — NOT EXECUTED

**Status: written but never run.** The sandbox that authored this repository could not
download TUM-VI (the raw-data host was blocked) and could not build ORB-SLAM3. No result in
this repository comes from this script. Do not cite it as evidence.

Before running, re-verify against the pinned ORB-SLAM3 commit (`0df83dde1c85c7ab91a0d47de7a29685d046f637`, tag v1.0-release):
- the example binary name and its argument order (`Examples/Stereo-Inertial/stereo_inertial_tum_vi`),
- the settings file (`Examples/Stereo-Inertial/TUM-VI.yaml`) and the vocabulary path,
- the TUM-VI dataset-license (CC BY 4.0, verified from the official page) and the exact `room` sequence names.

Licences: ORB-SLAM3 is GPL-3.0; TUM-VI is CC BY 4.0. Do not commit raw data or binaries.

Use: `./run_tumvi_room.sh /path/to/ORB_SLAM3 /path/to/dataset-room1_512_16`
Then convert the saved trajectory to TUM format and evaluate with
`python -m robotics_eval run --config configs/experiments/<new config>.json`
(a TUM-VI config does not exist yet; creating it is the next step once data can be downloaded).
