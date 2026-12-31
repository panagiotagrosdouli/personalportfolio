from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from .trajectory import Trajectory, TrajectoryError


@dataclass(frozen=True)
class Alignment:
    R: np.ndarray
    t: np.ndarray
    s: float
    mode: str

    def apply(self, traj: Trajectory) -> Trajectory:
        return traj.transformed(self.R, self.t, self.s)


def umeyama(est: np.ndarray, ref: np.ndarray, with_scale: bool = False) -> tuple[np.ndarray, np.ndarray, float]:
    """Least-squares (R, t, s) with ref ≈ s R est + t (Umeyama 1991, closed form)."""
    est, ref = np.asarray(est, float), np.asarray(ref, float)
    if est.shape != ref.shape or est.ndim != 2 or est.shape[1] != 3 or est.shape[0] < 3:
        raise TrajectoryError("alignment needs >= 3 matched 3-D points of equal shape")
    mu_e, mu_r = est.mean(0), ref.mean(0)
    xe, xr = est - mu_e, ref - mu_r
    var_e = (xe ** 2).sum() / est.shape[0]
    if var_e < 1e-18:
        raise TrajectoryError("estimated points are degenerate (zero spatial variance)")
    cov = xr.T @ xe / est.shape[0]
    U, D, Vt = np.linalg.svd(cov)
    S = np.eye(3)
    if np.linalg.det(U) * np.linalg.det(Vt) < 0:
        S[2, 2] = -1
    R = U @ S @ Vt
    s = float((D * np.diag(S)).sum() / var_e) if with_scale else 1.0
    t = mu_r - s * R @ mu_e
    return R, t, s


def align(est: Trajectory, ref: Trajectory, mode: str = "se3") -> Alignment:
    """mode: 'none' | 'se3' (rigid) | 'sim3' (rigid + scale, for monocular output).
    est/ref must already be associated one-to-one."""
    if mode == "none":
        return Alignment(np.eye(3), np.zeros(3), 1.0, mode)
    if mode not in ("se3", "sim3"):
        raise ValueError(f"unknown alignment mode {mode!r}")
    R, t, s = umeyama(est.p, ref.p, with_scale=(mode == "sim3"))
    return Alignment(R, t, s, mode)
