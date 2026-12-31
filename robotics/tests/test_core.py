import numpy as np
import pytest
from scipy.spatial.transform import Rotation

from robotics_eval.alignment import align, umeyama
from robotics_eval.association import associate
from robotics_eval.metrics import (ape, block_bootstrap_rmse_ci, evaluate_method, exceedance_intervals, rpe, tracking_gaps)
from robotics_eval.trajectory import Trajectory, TrajectoryError, load_tum


def rigid(R, t, traj, s=1.0):
    return traj.transformed(R, t, s)


def test_trajectory_rejects_bad_input():
    t = np.arange(5.0)
    p = np.zeros((5, 3))
    q = np.tile([0, 0, 0, 1.0], (5, 1))
    with pytest.raises(TrajectoryError):
        Trajectory(np.array([0, 1, 1, 2, 3.0]), p, q)
    with pytest.raises(TrajectoryError):
        Trajectory(t, p, q * 2)
    with pytest.raises(TrajectoryError):
        Trajectory(t, p * np.nan, q)
    with pytest.raises(TrajectoryError):
        Trajectory(t[:1], p[:1], q[:1])


def test_duplicate_timestamps_need_explicit_policy(tmp_path):
    f = tmp_path / "a.txt"
    f.write_text("0 0 0 0 0 0 0 1\n1 0 0 0 0 0 0 1\n1 1 0 0 0 0 0 1\n2 2 0 0 0 0 0 1\n")
    with pytest.raises(TrajectoryError, match="duplicate"):
        load_tum(f)
    tr = load_tum(f, duplicates="drop_first_duplicate")
    assert len(tr) == 3 and tr.p[1, 0] == 0 and "removed 1" in tr.notes[0]


def test_umeyama_recovers_known_sim3(spiral):
    R = Rotation.from_euler("xyz", [0.3, -0.7, 1.9]).as_matrix()
    t = np.array([3.0, -2.0, 0.5])
    est = rigid(R, t, spiral, s=0.0 + 2.5)  # est = 2.5 R ref + t
    Rr, tr, s = umeyama(est.p, spiral.p, with_scale=True)
    assert s == pytest.approx(1 / 2.5, rel=1e-9)
    assert np.allclose(s * est.p @ Rr.T + tr, spiral.p, atol=1e-9)
    assert np.linalg.det(Rr) == pytest.approx(1.0)


def test_umeyama_never_returns_reflection(spiral):
    mirrored = spiral.p * np.array([1, 1, -1.0])
    R, _, _ = umeyama(mirrored, spiral.p)
    assert np.linalg.det(R) == pytest.approx(1.0)


def test_umeyama_degenerate_raises():
    with pytest.raises(TrajectoryError):
        umeyama(np.zeros((10, 3)), np.random.default_rng(0).normal(size=(10, 3)))


def test_association_is_one_to_one_and_respects_tolerance(spiral):
    est = Trajectory(spiral.t[::2] + 0.004, spiral.p[::2], spiral.q[::2])
    r, e = associate(spiral, est, max_dt=0.05)
    assert len(set(r)) == len(r) == len(set(e))
    with pytest.raises(TrajectoryError):
        associate(spiral, Trajectory(spiral.t + 100, spiral.p, spiral.q), max_dt=0.01)
    r2, e2 = associate(spiral, Trajectory(spiral.t + 100, spiral.p, spiral.q), max_dt=0.01, est_time_offset=-100)
    assert len(r2) == len(spiral)


def test_ate_exact_for_rigid_transform_and_for_constant_offset(spiral):
    R = Rotation.from_euler("z", 0.8).as_matrix()
    est = rigid(R, np.array([1.0, 2.0, 3.0]), spiral)
    res = evaluate_method(spiral, est, alignment="se3")
    assert res.metrics["ate_translation_m"]["rmse"] < 1e-9
    assert res.metrics["ate_rotation_deg"]["rmse"] < 1e-6
    off = Trajectory(spiral.t, spiral.p + [0.1, 0, 0], spiral.q)
    res0 = evaluate_method(spiral, off, alignment="none")
    assert res0.metrics["ate_translation_m"]["rmse"] == pytest.approx(0.1)


def test_rpe_is_invariant_to_global_rigid_transform_and_detects_scale_drift(spiral):
    R = Rotation.from_euler("xyz", [0.2, 0.1, -1.0]).as_matrix()
    moved = rigid(R, np.array([5.0, 5.0, 5.0]), spiral)
    tr, ro, _ = rpe(spiral, moved, 1, "frames")
    assert tr.max() < 1e-9 and ro.max() < 1e-6
    scaled = Trajectory(spiral.t, spiral.p * 1.1, spiral.q)
    tr2, _, seg = rpe(spiral, scaled, 1, "frames")
    assert np.allclose(tr2, 0.1 * seg, rtol=1e-6)
    i = np.arange(len(spiral) - 1)
    tr3, _, seg3 = rpe(spiral, scaled, 2.0, "m")
    assert tr3.size > 0 and np.all(tr3 > 0)
    # error of a uniformly scaled trajectory is 0.1 x the CHORD of each segment; arc length is longer on a curve
    assert np.all(tr3 / seg3 < 0.1) and np.all(tr3 / seg3 > 0.09)


def test_drift_percent_matches_known_scale_error_on_a_straight_path():
    t = np.linspace(0, 50, 501)
    q = np.tile([0, 0, 0, 1.0], (t.size, 1))
    ref = Trajectory(t, np.stack([t, 0 * t, 0 * t], 1), q)
    est = Trajectory(t, ref.p * 1.05, q)
    res = evaluate_method(ref, est, alignment="none", rpe_metres=(1.0, 5.0))
    assert res.metrics["drift_percent"]["value"] == pytest.approx(5.0, rel=1e-6)


def test_tracking_gaps_and_exceedance():
    t = np.concatenate([np.arange(0, 5, 0.1), np.arange(8, 10, 0.1)])
    est = Trajectory(t, np.stack([t, 0 * t, 0 * t], 1), np.tile([0, 0, 0, 1.0], (t.size, 1)))
    gaps, med, thr = tracking_gaps(est)
    assert len(gaps) == 1 and gaps[0]["duration_s"] == pytest.approx(3.1, abs=1e-6)
    err = np.array([0, 0, 1, 1, 0, 2, 0.0])
    iv = exceedance_intervals(np.arange(7.0), err, 0.5)
    assert [(i["t_start"], i["t_end"]) for i in iv] == [(2, 3), (5, 5)]
    assert exceedance_intervals(np.arange(3.0), np.array([1, 1, 1.0]), 0.5)[0]["n_poses"] == 3


def test_bootstrap_is_seeded_and_brackets_rmse():
    rng = np.random.default_rng(1)
    err = np.abs(rng.normal(0.1, 0.02, 400))
    a, b = block_bootstrap_rmse_ci(err, 7), block_bootstrap_rmse_ci(err, 7)
    assert a == b
    rmse = float(np.sqrt(np.mean(err ** 2)))
    assert a["low"] < rmse < a["high"]
    assert block_bootstrap_rmse_ci(err[:5], 1) is None


def test_keyframe_output_disables_gap_detection(spiral):
    res = evaluate_method(spiral, spiral, gap_detection=False)
    assert res.metrics["failure_intervals"]["tracking_gaps"] is None
    assert "disabled" in res.metrics["failure_intervals"]["gap_detection"]


def test_unmeasured_quantities_are_declared_not_invented(spiral):
    m = evaluate_method(spiral, spiral).metrics
    assert set(m["not_measured"]) >= {"loop_closure_count", "uncertainty", "latency_cpu_memory"}
    assert m["yaw_error_deg"] is None
