from __future__ import annotations

import csv
import json
from pathlib import Path

import numpy as np

from .metrics import evaluate_method
from .report import (comparison_statement, environment_info, git_info, sha256_file, software_info, utc_now, validate_report, write_json)
from .trajectory import load_euroc_groundtruth, load_kitti, load_tum

ROOT = Path(__file__).resolve().parent.parent


class DataIntegrityError(RuntimeError):
    pass


def load_manifest() -> dict:
    return json.loads((ROOT / "datasets" / "manifest.json").read_text(encoding="utf-8"))


def verify_data(data_dir, manifest: dict | None = None) -> dict:
    """Check every manifest file that is present against its pinned SHA-256. Missing files are reported, not ignored."""
    manifest = manifest or load_manifest()
    data_dir = Path(data_dir)
    result = {"ok": [], "missing": [], "mismatch": []}
    for name, meta in manifest["validation_data"]["files"].items():
        p = data_dir / name
        if not p.exists():
            result["missing"].append(name)
        elif sha256_file(p) != meta["sha256"]:
            result["mismatch"].append(name)
        else:
            result["ok"].append(name)
    if result["mismatch"]:
        raise DataIntegrityError(f"checksum mismatch: {result['mismatch']}")
    return result


def _load(spec: dict, raw_dir: Path):
    path = raw_dir / spec["file"]
    fmt = spec["format"]
    dup = spec.get("duplicates", "error")
    if fmt == "tum":
        return load_tum(path, spec.get("frame", "unspecified"), dup)
    if fmt == "euroc_gt":
        return load_euroc_groundtruth(path, spec.get("frame", "unspecified"), dup)
    if fmt == "kitti":
        return load_kitti(path, raw_dir / spec["times_file"], spec.get("frame", "unspecified"))
    raise ValueError(f"unknown format {fmt}")


def _decimate(n: int, limit: int) -> np.ndarray:
    return np.arange(n) if n <= limit else np.unique(np.linspace(0, n - 1, limit).round().astype(int))


def run_experiment(config_path, raw_dir, out_dir) -> dict:
    cfg = json.loads(Path(config_path).read_text(encoding="utf-8"))
    manifest = load_manifest()
    raw_dir, out_dir = Path(raw_dir), Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    ds = manifest["datasets"][cfg["dataset_id"]]
    needed = [cfg["reference"]["file"], *(m["file"] for m in cfg["methods"])] + ([cfg["reference"]["times_file"]] if "times_file" in cfg["reference"] else [])
    pinned = manifest["validation_data"]["files"]
    for name in needed:
        if name not in pinned:
            raise DataIntegrityError(f"{name} is not pinned in the manifest")
        if not (raw_dir / name).exists():
            raise DataIntegrityError(f"{name} missing in {raw_dir}; run scripts/fetch_validation_data.sh")
        if sha256_file(raw_dir / name) != pinned[name]["sha256"]:
            raise DataIntegrityError(f"{name}: SHA-256 differs from manifest")
    ev = cfg["evaluation"]
    seed = int(cfg["seed"])
    ref = _load(cfg["reference"], raw_dir)
    methods, rows, evals = [], [], {}
    for m in cfg["methods"]:
        est = _load(m, raw_dir)
        res = evaluate_method(ref, est, alignment=m["alignment"], max_dt=ev["max_dt_s"], rpe_frames=tuple(ev.get("rpe_frames", [1])),
                              rpe_metres=tuple(ev.get("rpe_metres", [1.0])), gap_detection=m.get("gap_detection", True),
                              error_threshold_m=ev.get("error_threshold_m"), gravity_aligned=ev.get("gravity_aligned", False), seed=seed)
        evals[m["id"]] = res
        mt = res.metrics
        methods.append({
            "id": m["id"], "name": m["name"], "role": m["role"], "scope_label": "ALGORITHM ESTIMATE", "producer": m["producer"],
            "input": {"path": m["file"], "sha256": sha256_file(raw_dir / m["file"]), "preprocessing": list(est.notes)},
            "n_poses": len(est), "evaluation": mt, "limitations": m.get("limitations", [])})
        ci = mt["ate_translation_rmse_ci95_m"]
        d = mt["drift_percent"]
        rows.append({"id": m["id"], "name": m["name"], "alignment": m["alignment"], "n_associated": mt["n_associated"],
                     "ate_translation_rmse_m": mt["ate_translation_m"]["rmse"], "ate_ci95_low_m": ci and ci["low"], "ate_ci95_high_m": ci and ci["high"],
                     "ate_rotation_rmse_deg": mt["ate_rotation_deg"]["rmse"], "rpe_1frame_translation_rmse_m": next((r["translation_m"]["rmse"] for r in mt["rpe"] if r["unit"] == "frames"), None),
                     "drift_percent": d and d["value"], "scale_applied": mt["alignment"]["scale"]})
    outputs = []
    with open(out_dir / "metrics.csv", "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0]))
        w.writeheader(); w.writerows(rows)
    outputs.append(("metrics.csv", "table"))
    _plots(ref, evals, cfg, out_dir)
    outputs += [("trajectory_xy.png", "plot"), ("ate_over_time.png", "plot")]
    if ds["redistribution_of_raw_data"] == "allowed" and cfg.get("export_trajectories", False):
        limit = int(cfg.get("export_max_points", 600))
        payload = {"scope_labels": {"reference": "GROUND TRUTH", "estimates": "ALGORITHM ESTIMATE"}, "dataset_attribution": ds["attribution"],
                   "frames": ds["coordinate_frames"], "units": {"position": "m", "time": "s (relative to first reference pose)"}, "series": {}}
        r0 = evals[cfg["methods"][0]["id"]].ref_matched
        k = _decimate(len(r0), limit)
        t0 = float(r0.t[0])
        payload["reference"] = {"t": [round(float(x) - t0, 4) for x in r0.t[k]], "p": np.round(r0.p[k], 5).tolist()}
        for mid, res in evals.items():
            kk = _decimate(len(res.aligned), limit)
            payload["series"][mid] = {"t": [round(float(x) - t0, 4) for x in res.ref_matched.t[kk]], "p_aligned": np.round(res.aligned.p[kk], 5).tolist(),
                                      "ate_translation_m": np.round(res.arrays["ate_translation_m"][kk], 5).tolist()}
        write_json(out_dir / "trajectories.json", payload)
        outputs.append(("trajectories.json", "trajectory-data"))
    limitations = list(cfg["limitations"]) + [
        "Trajectory files are third-party outputs; this repository did not run the estimators or process raw sensor data in this experiment.",
        "Raw sensor data (images, IMU, LiDAR) were not available in the authoring environment.",
        "Uncertainty, loop-closure count, map quality, latency, CPU and memory are not measurable from trajectory files and are reported as not measured."]
    report = {
        "schema_version": "1.0", "experiment_id": cfg["experiment_id"], "created_utc": utc_now(), "git": git_info(ROOT),
        "software": software_info(), "environment": environment_info(), "seed": seed, "n_runs": 1,
        "config": {k: v for k, v in cfg.items() if k not in ("limitations",)},
        "scope_labels": {"reference_trajectory": "GROUND TRUTH", "estimated_trajectories": "ALGORITHM ESTIMATE", "recordings": "REAL RECORDED DATA",
                         "plots": "ILLUSTRATIVE VISUALIZATION"},
        "dataset": {**{k: v for k, v in ds.items() if k != "attribution"}, "attribution": ds["attribution"],
                    "reference_input": {"path": cfg["reference"]["file"], "sha256": sha256_file(raw_dir / cfg["reference"]["file"]),
                                        "preprocessing": list(ref.notes)}},
        "methods": methods,
        "comparison": {"primary_metric": "ate_translation_rmse_m", "table": rows,
                       "statement": comparison_statement(rows), "scope": "single deterministic evaluation; n_runs=1; no cross-run variability"},
        "outputs": [], "failure_state": {"state": "completed", "reason": "all methods evaluated"}, "limitations": limitations}
    for name, kind in outputs:
        publish = kind == "table" or (ds["redistribution_of_raw_data"] == "allowed" and cfg.get("export_trajectories", False))
        report["outputs"].append({"path": name, "kind": kind, "sha256": sha256_file(out_dir / name), "published_to_web": bool(publish),
                                  **({} if publish else {"withheld_reason": "trajectory-shaped data derived from a dataset whose licence does not allow redistribution"})})
    if any(m["evaluation"]["failure_intervals"]["tracking_gaps"] for m in methods):
        report["failure_state"] = {"state": "completed_with_warnings", "reason": "tracking gaps detected in at least one estimate (see per-method failure_intervals)"}
    validate_report(report)
    write_json(out_dir / "report.json", report)
    return report


def _plots(ref, evals, cfg, out_dir):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    first = next(iter(evals.values()))
    fig, ax = plt.subplots(figsize=(6.2, 5.2))
    ax.plot(first.ref_matched.p[:, 0], first.ref_matched.p[:, 1], "k-", lw=1.4, label="ground truth (reference)")
    for m in cfg["methods"]:
        a = evals[m["id"]].aligned
        ax.plot(a.p[:, 0], a.p[:, 1], lw=1.0, label=f"{m['name']} [{m['alignment']}-aligned]")
    ax.set_xlabel("x [m]"); ax.set_ylabel("y [m]"); ax.set_aspect("equal", "datalim"); ax.legend(fontsize=7)
    ax.set_title(f"{cfg['experiment_id']}: top view (estimates aligned to the reference)", fontsize=8)
    fig.tight_layout(); fig.savefig(out_dir / "trajectory_xy.png", dpi=130); plt.close(fig)
    fig, ax = plt.subplots(figsize=(7, 3.4))
    for m in cfg["methods"]:
        r = evals[m["id"]]
        ax.plot(r.arrays["t"] - r.arrays["t"][0], r.arrays["ate_translation_m"], lw=0.9, label=m["name"])
    ax.set_xlabel("time since first associated pose [s]"); ax.set_ylabel("translation error [m]"); ax.legend(fontsize=7)
    ax.set_title("Absolute translation error after alignment", fontsize=8)
    fig.tight_layout(); fig.savefig(out_dir / "ate_over_time.png", dpi=130); plt.close(fig)
