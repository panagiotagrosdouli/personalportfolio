import sys
from pathlib import Path

import numpy as np
import pytest
from scipy.spatial.transform import Rotation

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from robotics_eval.trajectory import Trajectory  # noqa: E402

RAW = Path(__file__).resolve().parent.parent / "data" / "raw" / "evo-test-data" / "test" / "data"


@pytest.fixture
def spiral():
    t = np.linspace(0, 20, 400)
    p = np.stack([2 * np.cos(0.4 * t), 2 * np.sin(0.4 * t), 0.1 * t], axis=1)
    q = Rotation.from_euler("zyx", np.stack([0.4 * t, 0.1 * np.sin(t), 0.05 * np.cos(t)], axis=1)).as_quat()
    return Trajectory(t, p, q, "world")


@pytest.fixture
def raw_dir():
    if not RAW.exists():
        pytest.skip("pinned validation data not fetched (run scripts/fetch_validation_data.sh)")
    return RAW
