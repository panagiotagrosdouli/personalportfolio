from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import numpy as np
from scipy.spatial.transform import Rotation


class TrajectoryError(ValueError):
    """Raised for malformed or physically inconsistent trajectory input."""


@dataclass(frozen=True)
class Trajectory:
    """Time-stamped SE(3) poses T_world<-body. t [s], p [m] (N,3), q (x,y,z,w) (N,4)."""

    t: np.ndarray
    p: np.ndarray
    q: np.ndarray
    frame: str = "unspecified"
    source: str = ""
    notes: tuple = ()  # human-readable preprocessing actions applied while loading

    def __post_init__(self):
        t, p, q = (np.asarray(a, dtype=float) for a in (self.t, self.p, self.q))
        if t.ndim != 1 or p.shape != (t.size, 3) or q.shape != (t.size, 4):
            raise TrajectoryError(f"shape mismatch: t{t.shape} p{p.shape} q{q.shape}")
        if t.size < 2:
            raise TrajectoryError("a trajectory needs at least 2 poses")
        if not (np.isfinite(t).all() and np.isfinite(p).all() and np.isfinite(q).all()):
            raise TrajectoryError("non-finite value in trajectory")
        if not np.all(np.diff(t) > 0):
            raise TrajectoryError("timestamps must be strictly increasing")
        norms = np.linalg.norm(q, axis=1)
        if np.any(np.abs(norms - 1.0) > 1e-2):
            raise TrajectoryError(f"quaternion norm outside 1±0.01 (worst {norms[np.argmax(np.abs(norms-1))]:.4f})")
        object.__setattr__(self, "t", t)
        object.__setattr__(self, "p", p)
        object.__setattr__(self, "q", q / norms[:, None])

    def __len__(self):
        return self.t.size

    @property
    def rotations(self) -> Rotation:
        return Rotation.from_quat(self.q)

    def path_length(self) -> float:
        return float(np.linalg.norm(np.diff(self.p, axis=0), axis=1).sum())

    def select(self, idx) -> "Trajectory":
        idx = np.asarray(idx)
        return Trajectory(self.t[idx], self.p[idx], self.q[idx], self.frame, self.source, self.notes)

    def transformed(self, R: np.ndarray, t: np.ndarray, s: float = 1.0) -> "Trajectory":
        """Apply x' = s R x + t to positions and R to orientations."""
        rot = Rotation.from_matrix(R)
        return Trajectory(self.t, s * (self.p @ R.T) + t, (rot * self.rotations).as_quat(), self.frame, self.source, self.notes)


def _read_rows(path: Path, min_cols: int) -> np.ndarray:
    rows = []
    with open(path, "r", encoding="utf-8") as fh:
        for ln, line in enumerate(fh, 1):
            s = line.strip()
            if not s or s.startswith("#"):
                continue
            parts = s.replace(",", " ").split()
            if len(parts) < min_cols:
                raise TrajectoryError(f"{path}:{ln}: expected >= {min_cols} columns, got {len(parts)}")
            try:
                rows.append([float(x) for x in parts[:min_cols]])
            except ValueError as exc:
                raise TrajectoryError(f"{path}:{ln}: {exc}") from exc
    if not rows:
        raise TrajectoryError(f"{path}: no data rows")
    return np.asarray(rows)


def _dedupe(a: np.ndarray, policy: str, path: Path):
    """Real recordings occasionally repeat a timestamp. policy 'error' refuses them; 'drop_first_duplicate'
    keeps the first row of each repeated stamp and records exactly what was removed."""
    dup = np.flatnonzero(np.diff(a[:, 0]) == 0) + 1
    if dup.size == 0:
        return a, ()
    if policy != "drop_first_duplicate":
        raise TrajectoryError(f"{path.name}: {dup.size} duplicate timestamp(s); pass duplicates='drop_first_duplicate' to remove them explicitly")
    keep = np.ones(a.shape[0], bool)
    keep[dup] = False
    return a[keep], (f"removed {dup.size} row(s) with a repeated timestamp (kept first) in {path.name}",)


def load_tum(path, frame="unspecified", duplicates="error") -> Trajectory:
    """TUM format: `t x y z qx qy qz qw` (t in seconds)."""
    path = Path(path)
    a, notes = _dedupe(_read_rows(path, 8), duplicates, path)
    return Trajectory(a[:, 0], a[:, 1:4], a[:, 4:8], frame, str(path), notes)


def load_euroc_groundtruth(path, frame="unspecified", duplicates="error") -> Trajectory:
    """EuRoC state_groundtruth_estimate0/data.csv: ns timestamp, p(3), q (w,x,y,z), ...
    Only the first 8 columns are used; velocities and IMU biases are ignored here."""
    path = Path(path)
    a, notes = _dedupe(_read_rows(path, 8), duplicates, path)
    q_xyzw = a[:, [5, 6, 7, 4]]
    return Trajectory(a[:, 0] * 1e-9, a[:, 1:4], q_xyzw, frame, str(path), notes)


def load_kitti(poses_path, times_path, frame="unspecified") -> Trajectory:
    """KITTI odometry: each row is a row-major 3x4 [R|t]; a separate file gives times [s]."""
    poses_path, times_path = Path(poses_path), Path(times_path)
    a = _read_rows(poses_path, 12)
    times = _read_rows(times_path, 1)[:, 0]
    if times.size != a.shape[0]:
        raise TrajectoryError(f"{poses_path.name}: {a.shape[0]} poses but {times.size} timestamps")
    T = a.reshape(-1, 3, 4)
    R = T[:, :, :3]
    if np.abs(np.einsum("nij,nkj->nik", R, R) - np.eye(3)).max() > 1e-4:
        raise TrajectoryError(f"{poses_path.name}: rotation block is not orthonormal")
    return Trajectory(times, T[:, :, 3], Rotation.from_matrix(R).as_quat(), frame, str(poses_path))
