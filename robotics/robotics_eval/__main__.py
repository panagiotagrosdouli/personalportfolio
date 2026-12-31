from __future__ import annotations

import argparse
import json
import shutil
import sys
from pathlib import Path

from .experiment import ROOT, DataIntegrityError, run_experiment, verify_data
from .report import sha256_file


def render_markdown(report: dict) -> str:
    L = [f"# {report['experiment_id']}", "", f"- Created (UTC): {report['created_utc']}", f"- Git: `{report['git']['commit']}` (dirty: {report['git']['dirty']})",
         f"- Dataset: {report['dataset']['name']} / {report['dataset']['sequence']} — licence {report['dataset']['license']} (verified: {report['dataset']['license_verified']})",
         f"- Seed: {report['seed']}, runs: {report['n_runs']}, state: **{report['failure_state']['state']}**", "",
         "Scope: recordings = REAL RECORDED DATA; reference = GROUND TRUTH; estimates = ALGORITHM ESTIMATE (third-party outputs, not run here).", "",
         "| method | alignment | n | ATE RMSE [m] | 95% block-bootstrap CI [m] | rot RMSE [deg] | RPE(1 frame) RMSE [m] | drift [%] |", "|---|---|---|---|---|---|---|---|"]
    f = lambda v: "n/a" if v is None else f"{v:.4g}"
    for r in report["comparison"]["table"]:
        ci = "n/a" if r["ate_ci95_low_m"] is None else f"{r['ate_ci95_low_m']:.4g}–{r['ate_ci95_high_m']:.4g}"
        L.append(f"| {r['name']} | {r['alignment']} | {r['n_associated']} | {f(r['ate_translation_rmse_m'])} | {ci} | {f(r['ate_rotation_rmse_deg'])} | {f(r['rpe_1frame_translation_rmse_m'])} | {f(r['drift_percent'])} |")
    L += ["", report["comparison"]["statement"], "", "## Limitations", *[f"- {x}" for x in report["limitations"]], ""]
    return "\n".join(L)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="robotics_eval")
    sub = ap.add_subparsers(dest="cmd", required=True)
    v = sub.add_parser("verify-data"); v.add_argument("data_dir")
    r = sub.add_parser("run"); r.add_argument("config"); r.add_argument("--raw", required=True); r.add_argument("--out", required=True)
    e = sub.add_parser("export-web"); e.add_argument("out_dir"); e.add_argument("--dest", required=True)
    a = ap.parse_args(argv)
    try:
        if a.cmd == "verify-data":
            res = verify_data(a.data_dir); print(json.dumps(res, indent=2)); return 0 if not res["missing"] else 2
        if a.cmd == "run":
            rep = run_experiment(a.config, a.raw, a.out)
            (Path(a.out) / "report.md").write_text(render_markdown(rep), encoding="utf-8")
            print(f"report: {Path(a.out) / 'report.json'}  state={rep['failure_state']['state']}"); return 0
        if a.cmd == "export-web":
            src, dest = Path(a.out_dir), Path(a.dest)
            dest.mkdir(parents=True, exist_ok=True)
            rep = json.loads((src / "report.json").read_text(encoding="utf-8"))
            publish_geometry = bool(rep["config"].get("export_trajectories", False))
            # Trajectory-shaped files (data and plots) are published only where the dataset licence allows redistribution.
            names = ["report.json", "report.md", "metrics.csv"] + (["trajectories.json", "trajectory_xy.png", "ate_over_time.png"] if publish_geometry else [])
            for name in names:
                if (src / name).exists():
                    shutil.copy2(src / name, dest / name)
            print(f"exported {len(list(dest.iterdir()))} files to {dest}"); return 0
    except DataIntegrityError as exc:
        print(f"DATA INTEGRITY ERROR: {exc}", file=sys.stderr); return 3
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
