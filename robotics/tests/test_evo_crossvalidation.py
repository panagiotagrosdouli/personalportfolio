"""Cross-validate the metric implementations against evo (GPL-3, independent implementation)
on real third-party trajectories. Both tools are fed the SAME associated pose pairs (evo's
association), so only alignment, APE and RPE arithmetic are compared."""
import numpy as np
import pytest

evo = pytest.importorskip("evo")
from evo.core import metrics as em, sync as esync  # noqa: E402
from evo.core.metrics import PoseRelation, Unit  # noqa: E402
from evo.tools import file_interface as fi  # noqa: E402

from robotics_eval.alignment import align  # noqa: E402
from robotics_eval.metrics import ape, rpe  # noqa: E402
from robotics_eval.trajectory import Trajectory  # noqa: E402


def to_mine(t):
    q = t.orientations_quat_wxyz[:, [1, 2, 3, 0]]
    return Trajectory(t.timestamps, t.positions_xyz, q)


def evo_ape_rmse(ref, est, mode):
    import copy
    e = copy.deepcopy(est)
    if mode == "se3":
        e.align(ref, correct_scale=False)
    elif mode == "sim3":
        e.align(ref, correct_scale=True)
    m = em.APE(PoseRelation.translation_part)
    m.process_data((ref, e))
    r = em.APE(PoseRelation.rotation_angle_deg)
    r.process_data((ref, e))
    return m.get_statistic(em.StatisticsType.rmse), r.get_statistic(em.StatisticsType.rmse)


CASES = [
    ("fr2_desk_groundtruth.txt", "fr2_desk_ORB.txt", "tum", "se3", 0.02),
    ("fr2_desk_groundtruth.txt", "fr2_desk_ORB_kf_mono.txt", "tum", "sim3", 0.02),
    ("V102_groundtruth.csv", "V102.txt", "euroc", "se3", 0.02),
]


@pytest.mark.parametrize("gt,est,fmt,mode,dt", CASES)
def test_ape_and_rpe_match_evo(raw_dir, gt, est, fmt, mode, dt):
    ref = fi.read_euroc_csv_trajectory(raw_dir / gt) if fmt == "euroc" else fi.read_tum_trajectory_file(raw_dir / gt)
    e = fi.read_tum_trajectory_file(raw_dir / est)
    ref_s, est_s = esync.associate_trajectories(ref, e, max_diff=dt)
    mine_ref, mine_est = to_mine_unsorted(ref_s), to_mine_unsorted(est_s)
    evo_t, evo_r = evo_ape_rmse(ref_s, est_s, mode)
    a = align(mine_est, mine_ref, mode).apply(mine_est)
    t_err, r_err = ape(mine_ref, a)
    assert np.sqrt(np.mean(t_err ** 2)) == pytest.approx(evo_t, rel=1e-6, abs=1e-9)
    assert np.sqrt(np.mean(r_err ** 2)) == pytest.approx(evo_r, rel=1e-5, abs=1e-7)
    em_rpe = em.RPE(PoseRelation.translation_part, 1.0, Unit.frames, 0.0, False)
    import copy
    e2 = copy.deepcopy(est_s)
    if mode != "none":
        e2.align(ref_s, correct_scale=(mode == "sim3"))
    em_rpe.process_data((ref_s, e2))
    tr, _, _ = rpe(mine_ref, a, 1, "frames")
    assert np.sqrt(np.mean(tr ** 2)) == pytest.approx(em_rpe.get_statistic(em.StatisticsType.rmse), rel=1e-6, abs=1e-9)


def to_mine_unsorted(t):
    """evo's reference-driven association can repeat estimate poses; timestamps are used only as labels here."""
    q = t.orientations_quat_wxyz[:, [1, 2, 3, 0]]
    stamps = np.arange(len(t.positions_xyz), dtype=float)
    return Trajectory(stamps, t.positions_xyz, q)


def test_kitti_ape_matches_evo(raw_dir):
    ref = fi.read_kitti_poses_file(raw_dir / "KITTI_00_gt.txt")
    est = fi.read_kitti_poses_file(raw_dir / "KITTI_00_ORB.txt")
    import copy
    e = copy.deepcopy(est)
    e.align(ref)
    m = em.APE(PoseRelation.translation_part)
    m.process_data((ref, e))
    a, b = to_mine_unsorted(ref), to_mine_unsorted(est)
    t_err, _ = ape(a, align(b, a, "se3").apply(b))
    assert np.sqrt(np.mean(t_err ** 2)) == pytest.approx(m.get_statistic(em.StatisticsType.rmse), rel=1e-6)
