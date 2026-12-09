# Public thesis aggregate provenance

Selected aggregates transcribed from the author's own private thesis archive at source revision `54851f8b28e8c4d944091dbec7366cfab358dbef`. The user requested publication of thesis results only; the raw dataset, per-window records, code, checkpoints and private repository URL are intentionally excluded.

- RQ1 master: 20 controlled rows, 5 model families × 4 VRU groups, scene_disjoint_v3, 3 Hz, OBS=11, PRED=14, seed 42. ADE/FDE in metres; only MDN NLL is shown as loss. Project MambaV2 is the custom encoder, not official Mamba-2. The evaluated Transformer lacks explicit positional encoding.
- RQ4 master: 62 matched pedestrian windows, separately 27 anchor-visible windows for 1 m proximity-risk calibration, 100 sampled futures. Paired GRU–MDN differences were not significant; Mean–MAP FDE difference 0.008018 m (95% CI 0.003147–0.012588, permutation p≈0.00176).
- RQ2 candidate: four historical pedestrian rows. Full context used 1.0 s stride, ablations 0.1 s. The source comparability audit marks every row ineligible for final ranking; no causal claim is made.

Numerical results are author-reported experimental outputs, not independently rerun. No unpublished independent project is promoted.
