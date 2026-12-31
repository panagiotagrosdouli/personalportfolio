from __future__ import annotations

import datetime as _dt
import hashlib
import json
import os
import platform
import subprocess
from pathlib import Path

import numpy as np
import scipy

from . import __version__

SCHEMA_PATH = Path(__file__).resolve().parent.parent / "schemas" / "experiment_report.schema.json"


def sha256_file(path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def git_info(repo_dir) -> dict:
    def run(*a):
        return subprocess.run(["git", "-C", str(repo_dir), *a], capture_output=True, text=True, timeout=20)
    try:
        sha = run("rev-parse", "HEAD")
        if sha.returncode != 0:
            return {"commit": "unknown", "dirty": None}
        dirty = bool(run("status", "--porcelain", "--untracked-files=no").stdout.strip())
        return {"commit": sha.stdout.strip(), "dirty": dirty}
    except (OSError, subprocess.SubprocessError):
        return {"commit": "unknown", "dirty": None}


def software_info() -> dict:
    info = {"python": platform.python_version(), "numpy": np.__version__, "scipy": scipy.__version__, "robotics_eval": __version__}
    try:
        import matplotlib
        info["matplotlib"] = matplotlib.__version__
    except ImportError:
        pass
    return info


def environment_info() -> dict:
    return {"platform": platform.platform(), "machine": platform.machine(), "cpu_count": os.cpu_count() or 0,
            "container": os.path.exists("/.dockerenv"), "note": "Software environment of the evaluation run, not of the original recording."}


def comparison_statement(rows: list[dict], metric: str = "ate_translation_rmse_m") -> str:
    """Neutral, measurement-bound wording. Never says 'better' or 'improved'."""
    ok = [r for r in rows if r.get(metric) is not None]
    if len(ok) < 2:
        return "Fewer than two methods produced the primary metric; no comparison is made."
    ok.sort(key=lambda r: r[metric])
    a, b = ok[0], ok[-1]
    text = (f"On this sequence and under the stated alignment, '{a['name']}' has a lower ATE translation RMSE ({a[metric]:.4g} m) "
            f"than '{b['name']}' ({b[metric]:.4g} m). ")
    lo_a, hi_a, lo_b, hi_b = a.get("ate_ci95_low_m"), a.get("ate_ci95_high_m"), b.get("ate_ci95_low_m"), b.get("ate_ci95_high_m")
    if None not in (lo_a, hi_a, lo_b, hi_b):
        if hi_a >= lo_b:
            text += "Their within-run 95% block-bootstrap intervals overlap, so this measurement does not separate the two methods. "
        else:
            text += "Their within-run 95% block-bootstrap intervals do not overlap. "
    return text + ("This is one deterministic evaluation of one recording; it does not establish that either method is generally more accurate, "
                   "and the estimators' configurations are unknown or differ.")


def validate_report(report: dict) -> None:
    import jsonschema
    schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
    jsonschema.Draft202012Validator(schema, format_checker=jsonschema.FormatChecker()).validate(report)


def utc_now() -> str:
    return _dt.datetime.now(_dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def write_json(path, obj) -> None:
    Path(path).write_text(json.dumps(obj, indent=2, ensure_ascii=False, allow_nan=False) + "\n", encoding="utf-8")
