import sys
from pathlib import Path
import pytest
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from evaluate import evaluate

def test_identical_trajectory(tmp_path):
    p = tmp_path / "poses.txt"
    p.write_text("0 0 0 0 0 0 0 1\n1 1 0 0 0 0 0 1\n2 1 1 0 0 0 0 1\n3 1 1 1 0 0 0 1\n")
    result = evaluate(p, p)
    assert result["matched_poses"] == 4
    assert result["ate_rmse_m"] == pytest.approx(0, abs=1e-10)
    assert result["rpe_one_frame_rmse_m"] == pytest.approx(0, abs=1e-10)
