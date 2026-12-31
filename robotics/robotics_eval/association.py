from __future__ import annotations

import numpy as np

from .trajectory import Trajectory, TrajectoryError


def associate(ref: Trajectory, est: Trajectory, max_dt: float = 0.01, est_time_offset: float = 0.0):
    """One-to-one nearest-timestamp association driven by the estimate.

    For every estimated pose the nearest reference pose within `max_dt` seconds is chosen;
    if two estimates claim the same reference pose, only the closer one is kept. Returns
    (ref_idx, est_idx) sorted by time. Raises if fewer than 3 pairs remain.
    NOTE: evo instead iterates over the reference stamps, which may match one estimate
    several times; numbers from the two tools can therefore differ slightly.
    """
    te = est.t + est_time_offset
    j = np.searchsorted(ref.t, te)
    lo, hi = np.clip(j - 1, 0, ref.t.size - 1), np.clip(j, 0, ref.t.size - 1)
    use_hi = np.abs(ref.t[hi] - te) < np.abs(ref.t[lo] - te)
    nearest = np.where(use_hi, hi, lo)
    dt = np.abs(ref.t[nearest] - te)
    ok = dt <= max_dt
    cand = np.flatnonzero(ok)
    best: dict[int, tuple[float, int]] = {}
    for i in cand:
        r = int(nearest[i])
        if r not in best or dt[i] < best[r][0]:
            best[r] = (float(dt[i]), int(i))
    if len(best) < 3:
        raise TrajectoryError(f"only {len(best)} pose pairs within {max_dt}s; check timestamps/offset")
    pairs = sorted((e, r) for r, (_, e) in best.items())
    est_idx = np.array([e for e, _ in pairs])
    ref_idx = np.array([r for _, r in pairs])
    return ref_idx, est_idx
