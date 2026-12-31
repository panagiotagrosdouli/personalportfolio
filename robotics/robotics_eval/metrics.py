from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np
from scipy.spatial.transform import Rotation

from .alignment import align
from .association import associate
from .trajectory import Trajectory, TrajectoryError


def stats(x: np.ndarray) -> dict:
    x = np.asarray(x, float)
    if x.size == 0:
        return {k: None for k in ("rmse", "mean", "median", "std", "min", "max")} | {"n": 0}
    return {"rmse": float(np.sqrt(np.mean(x ** 2))), "mean": float(x.mean()), "median": float(np.median(x)),
            "std": float(x.std()), "min": float(x.min()), "max": float(x.max()), "n": int(x.size)}


def ape(ref: Trajectory, est_aligned: Trajectory):
    """Absolute pose error on associated, already-aligned trajectories.
    Returns (translation error [m] per pose, rotation angle error [deg] per pose)."""
    trans = np.linalg.norm(ref.p - est_aligned.p, axis=1)
    rel = ref.rotations.inv() * est_aligned.rotations
    rot = np.degrees(np.linalg.norm(rel.as_rotvec(), axis=1))
    return trans, rot


def _pairs_frames(n: int, delta: int):
    if delta < 1 or delta >= n:
        raise ValueError(f"delta {delta} invalid for {n} poses")
    i = np.arange(0, n - delta)
    return i, i + delta


def _pairs_metres(ref: Trajectory, delta: float, max_overshoot: float = 1.2):
    cd = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(ref.p, axis=0), axis=1))])
    i = np.arange(cd.size)
    j = np.searchsorted(cd, cd + delta, side="left")
    ok = (j < cd.size)
    ok[ok] &= (cd[j[ok]] - cd[i[ok]]) <= delta * max_overshoot
    return i[ok], j[ok], (cd[j[ok]] - cd[i[ok]])


def rpe(ref: Trajectory, est: Trajectory, delta: float, unit: str = "frames"):
    """Relative pose error E = (Q_i^-1 Q_j)^-1 (P_i^-1 P_j), Q reference, P estimate.
    Returns (translation error [m], rotation error [deg], reference segment length [m]).
    Segment length is the reference ARC length for unit 'm' (KITTI convention) and the straight
    chord between the two poses for unit 'frames'; for curved segments chord < arc, so a
    percentage computed from unit 'm' is slightly below the naive scale error."""
    if unit == "frames":
        i, j = _pairs_frames(len(ref), int(delta))
        seg = np.linalg.norm(ref.p[j] - ref.p[i], axis=1)
    elif unit == "m":
        i, j, seg = _pairs_metres(ref, float(delta))
    else:
        raise ValueError("unit must be 'frames' or 'm'")
    if i.size == 0:
        return np.array([]), np.array([]), np.array([])
    Rq, Rp = ref.rotations.as_matrix(), est.rotations.as_matrix()
    dq = np.einsum("nji,njk->nik", Rq[i], ref.p[j][:, :, None] - ref.p[i][:, :, None])[..., 0]
    dp = np.einsum("nji,njk->nik", Rp[i], est.p[j][:, :, None] - est.p[i][:, :, None])[..., 0]
    Rq_rel = np.einsum("nji,njk->nik", Rq[i], Rq[j])
    Rp_rel = np.einsum("nji,njk->nik", Rp[i], Rp[j])
    e_t = np.einsum("nji,nj->ni", Rq_rel, dp - dq)
    e_R = np.einsum("nji,njk->nik", Rq_rel, Rp_rel)
    rot = np.degrees(np.linalg.norm(Rotation.from_matrix(e_R).as_rotvec(), axis=1))
    return np.linalg.norm(e_t, axis=1), rot, seg


def velocity_rmse(ref: Trajectory, est_aligned: Trajectory):
    """RMSE of finite-difference velocity vectors (m/s) between consecutive associated poses.
    Derived from differentiated positions, hence noisier than a true velocity estimate."""
    dt = np.diff(ref.t)
    ok = dt > 0
    vr = np.diff(ref.p, axis=0)[ok] / dt[ok, None]
    ve = np.diff(est_aligned.p, axis=0)[ok] / dt[ok, None]
    return float(np.sqrt(np.mean(np.sum((vr - ve) ** 2, axis=1)))) if vr.size else None


def yaw_error_deg(ref: Trajectory, est_aligned: Trajectory):
    """Signed yaw (rotation about +z of the common frame) of R_ref^T R_est. Meaningful only
    when the common frame's z axis is gravity-aligned (caller decides)."""
    R = (ref.rotations.inv() * est_aligned.rotations).as_matrix()
    return np.degrees(np.arctan2(R[:, 1, 0], R[:, 0, 0]))


def tracking_gaps(est: Trajectory, gap_factor: float = 5.0, min_gap_s: float | None = None):
    """Intervals where the *estimate* stops producing poses for longer than
    max(gap_factor * median sample period, min_gap_s). Only gaps visible in the output file are
    detectable; a backend that keeps emitting poses while lost is not caught by this test."""
    dt = np.diff(est.t)
    med = float(np.median(dt))
    thr = max(gap_factor * med, min_gap_s or 0.0)
    idx = np.flatnonzero(dt > thr)
    return [{"t_start": float(est.t[k]), "t_end": float(est.t[k + 1]), "duration_s": float(dt[k])} for k in idx], med, thr


def exceedance_intervals(t: np.ndarray, err: np.ndarray, threshold: float):
    """Contiguous runs of associated poses whose translation error exceeds `threshold` [m]."""
    over = err > threshold
    out, start = [], None
    for k, flag in enumerate(over):
        if flag and start is None:
            start = k
        if (not flag or k == over.size - 1) and start is not None:
            end = k if flag else k - 1
            out.append({"t_start": float(t[start]), "t_end": float(t[end]), "n_poses": int(end - start + 1),
                        "max_error_m": float(err[start:end + 1].max())})
            start = None
    return out


def block_bootstrap_rmse_ci(err: np.ndarray, seed: int, block: int | None = None, n_boot: int = 1000, level: float = 0.95):
    """Circular block bootstrap CI of the RMSE of a (serially correlated) error sequence.
    Describes sampling variability of the error estimate WITHIN this single run only; it says
    nothing about run-to-run or sequence-to-sequence variability."""
    n = err.size
    if n < 10:
        return None
    b = block or max(2, int(round(np.sqrt(n))))
    rng = np.random.default_rng(seed)
    sq = err ** 2
    nblocks = int(np.ceil(n / b))
    starts = rng.integers(0, n, size=(n_boot, nblocks))
    idx = (starts[:, :, None] + np.arange(b)[None, None, :]) % n
    sample = sq[idx.reshape(n_boot, -1)[:, :n]]
    r = np.sqrt(sample.mean(axis=1))
    lo, hi = np.quantile(r, [(1 - level) / 2, 1 - (1 - level) / 2])
    return {"level": level, "low": float(lo), "high": float(hi), "block": int(b), "n_boot": n_boot, "seed": seed,
            "scope": "within-run sampling variability only"}


@dataclass
class MethodEvaluation:
    metrics: dict
    arrays: dict = field(default_factory=dict)
    aligned: Trajectory | None = None
    ref_matched: Trajectory | None = None


def evaluate_method(ref: Trajectory, est: Trajectory, *, alignment: str = "se3", max_dt: float = 0.01,
                    time_offset: float = 0.0, rpe_frames: tuple[int, ...] = (1,), rpe_metres: tuple[float, ...] = (1.0,),
                    gap_factor: float = 5.0, gap_detection: bool = True, error_threshold_m: float | None = None,
                    gravity_aligned: bool = False, seed: int = 0) -> MethodEvaluation:
    ref_idx, est_idx = associate(ref, est, max_dt, time_offset)
    ref_m, est_m = ref.select(ref_idx), est.select(est_idx)
    al = align(est_m, ref_m, alignment)
    est_a = al.apply(est_m)
    ate_t, ate_r = ape(ref_m, est_a)
    gaps, med_dt, gap_thr = tracking_gaps(est, gap_factor) if gap_detection else (None, None, None)
    m: dict = {
        "n_estimate_poses": len(est), "n_reference_poses": len(ref), "n_associated": int(ref_idx.size),
        "association": {"max_dt_s": max_dt, "time_offset_s": time_offset, "rule": "nearest reference per estimate, one-to-one"},
        "alignment": {"mode": al.mode, "scale": al.s,
                      "rotation_deg_from_identity": float(np.degrees(np.linalg.norm(Rotation.from_matrix(al.R).as_rotvec()))),
                      "translation_m": [float(v) for v in al.t]},
        "ate_translation_m": stats(ate_t),
        "ate_translation_rmse_ci95_m": block_bootstrap_rmse_ci(ate_t, seed),
        "ate_rotation_deg": stats(ate_r),
        "velocity_rmse_m_s": velocity_rmse(ref_m, est_a),
        "reference_path_length_m": ref_m.path_length(),
        "associated_duration_s": float(ref_m.t[-1] - ref_m.t[0]),
        "estimate_time_coverage": {"est_start_s": float(est.t[0]), "est_end_s": float(est.t[-1]),
                                   "ref_start_s": float(ref.t[0]), "ref_end_s": float(ref.t[-1])},
        "yaw_error_deg": None, "yaw_note": "not computed: common frame is not declared gravity-aligned",
        "rpe": [], "drift_percent": None,
        "failure_intervals": {"tracking_gaps": gaps, "gap_detection": ("enabled" if gap_detection else "disabled: keyframe-only output has no continuous frame stream"), "median_sample_period_s": med_dt, "gap_threshold_s": gap_thr,
                              "error_exceedance": exceedance_intervals(ref_m.t, ate_t, error_threshold_m) if error_threshold_m else None,
                              "error_threshold_m": error_threshold_m},
        "not_measured": {"loop_closure_count": "not exported by the estimator output file",
                         "map_coverage_completeness": "no map artifact in this experiment",
                         "latency_cpu_memory": "not recorded in third-party trajectory files",
                         "uncertainty": "estimator covariance not present in the output file; none invented"},
    }
    if gravity_aligned:
        y = yaw_error_deg(ref_m, est_a)
        m["yaw_error_deg"] = stats(np.abs(y)); m["yaw_note"] = "absolute yaw of R_ref^T R_est about +z of the declared gravity-aligned frame"
    for d in rpe_frames:
        if d < len(ref_m):
            tr, ro, seg = rpe(ref_m, est_a, d, "frames")
            m["rpe"].append({"delta": d, "unit": "frames", "translation_m": stats(tr), "rotation_deg": stats(ro), "n_pairs": int(tr.size)})
    drift_samples = []
    for d in rpe_metres:
        tr, ro, seg = rpe(ref_m, est_a, d, "m")
        if tr.size:
            m["rpe"].append({"delta": d, "unit": "m", "translation_m": stats(tr), "rotation_deg": stats(ro), "n_pairs": int(tr.size),
                             "translation_percent_of_segment": float(np.mean(tr / np.maximum(seg, 1e-9)) * 100.0)})
            drift_samples.append(np.mean(tr / np.maximum(seg, 1e-9)) * 100.0)
    if drift_samples:
        m["drift_percent"] = {"value": float(np.mean(drift_samples)), "definition": "mean over segment lengths of mean(translational RPE / reference segment length) x 100",
                              "segment_lengths_m": list(rpe_metres)}
    return MethodEvaluation(m, {"t": ref_m.t, "ate_translation_m": ate_t, "ate_rotation_deg": ate_r}, est_a, ref_m)
