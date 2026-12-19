"""Evaluate TUM-format position trajectories using evo; no synthetic fallback."""
import argparse
import json
from pathlib import Path
from evo.core import sync, metrics
from evo.tools import file_interface

def evaluate(reference, estimate, tolerance=0.01):
    ref = file_interface.read_tum_trajectory_file(str(reference))
    est = file_interface.read_tum_trajectory_file(str(estimate))
    ref, est = sync.associate_trajectories(ref, est, max_diff=tolerance)
    if ref.num_poses < 3:
        raise ValueError("Insufficient matched poses")
    est.align(ref, correct_scale=False)
    ape = metrics.APE(metrics.PoseRelation.translation_part)
    ape.process_data((ref, est))
    rpe = metrics.RPE(metrics.PoseRelation.translation_part, delta=1, delta_unit=metrics.Unit.frames, all_pairs=True)
    rpe.process_data((ref, est))
    return {"matched_poses": ref.num_poses, "alignment": "SE3", "max_timestamp_difference_s": tolerance, "ate_rmse_m": float(ape.get_statistic(metrics.StatisticsType.rmse)), "rpe_one_frame_rmse_m": float(rpe.get_statistic(metrics.StatisticsType.rmse))}

if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("reference", type=Path)
    p.add_argument("estimate", type=Path)
    p.add_argument("output", type=Path)
    a = p.parse_args()
    result = evaluate(a.reference, a.estimate)
    a.output.parent.mkdir(parents=True, exist_ok=True)
    a.output.write_text(json.dumps(result, indent=2, allow_nan=False) + "\n")
