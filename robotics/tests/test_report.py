import copy
import json
from pathlib import Path

import jsonschema
import pytest

from robotics_eval.experiment import load_manifest, run_experiment, verify_data
from robotics_eval.report import comparison_statement, validate_report

ROOT = Path(__file__).resolve().parent.parent


def test_statement_never_claims_better_or_improved():
    rows = [{"name": "A", "ate_translation_rmse_m": 0.1, "ate_ci95_low_m": 0.09, "ate_ci95_high_m": 0.11},
            {"name": "B", "ate_translation_rmse_m": 0.2, "ate_ci95_low_m": 0.18, "ate_ci95_high_m": 0.22}]
    s = comparison_statement(rows).lower()
    assert "better" not in s and "improved" not in s and "superior" not in s and "does not overlap" not in s
    assert "do not overlap" in s
    assert "no comparison" in comparison_statement(rows[:1])


def test_manifest_marks_unverified_licences_honestly():
    m = load_manifest()
    euroc = next(c for c in m["candidates"] if c["id"] == "euroc-mav")
    assert euroc["license_verified"] is False and euroc["redistribution"] == "unknown"
    assert next(c for c in m["candidates"] if c["id"] == "tum-vi")["license_verified"] is True
    assert "NOT EXECUTED" in m["selected_first_vertical_slice"]["status"]


@pytest.fixture(scope="module")
def report(tmp_path_factory):
    from conftest import RAW
    if not RAW.exists():
        pytest.skip("validation data not fetched")
    out = tmp_path_factory.mktemp("exp")
    return run_experiment(ROOT / "configs/experiments/tum-rgbd-fr2-desk.json", RAW, out), out


def test_real_report_is_schema_valid_and_complete(report):
    rep, out = report
    validate_report(rep)
    for k in ("experiment_id", "git", "software", "environment", "seed", "dataset", "outputs", "limitations"):
        assert k in rep
    assert rep["dataset"]["license"] == "CC BY 4.0" and rep["dataset"]["license_verified"] is True
    assert all(m["producer"]["run_by_this_repository"] is False for m in rep["methods"])
    assert all(m["scope_label"] == "ALGORITHM ESTIMATE" for m in rep["methods"])
    for o in rep["outputs"]:
        assert (out / o["path"]).exists()
    json.dumps(rep, allow_nan=False)


def test_schema_rejects_missing_provenance(report):
    rep, _ = report
    bad = copy.deepcopy(rep)
    del bad["dataset"]["license"]
    with pytest.raises(jsonschema.ValidationError):
        validate_report(bad)
    bad = copy.deepcopy(rep)
    bad["methods"][0]["scope_label"] = "GROUND TRUTH"
    with pytest.raises(jsonschema.ValidationError):
        validate_report(bad)
    bad = copy.deepcopy(rep)
    bad["methods"] = bad["methods"][:1]
    with pytest.raises(jsonschema.ValidationError):
        validate_report(bad)


def test_tampered_input_is_refused(tmp_path):
    from conftest import RAW
    if not RAW.exists():
        pytest.skip("validation data not fetched")
    import shutil
    from robotics_eval.experiment import DataIntegrityError
    for f in RAW.iterdir():
        if f.is_file():
            shutil.copy2(f, tmp_path / f.name)
    with open(tmp_path / "fr2_desk_ORB.txt", "a") as fh:
        fh.write("1311868999.0 0 0 0 0 0 0 1\n")
    with pytest.raises(DataIntegrityError):
        run_experiment(ROOT / "configs/experiments/tum-rgbd-fr2-desk.json", tmp_path, tmp_path / "o")
    with pytest.raises(DataIntegrityError):
        verify_data(tmp_path)
