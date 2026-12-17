#!/usr/bin/env python3
"""Offline COLMAP workbench. Use only original, authorized multi-view photos.
No uploads, no inferred metric scale, no synthesized photographs.
See https://colmap.github.io/cli.html and https://colmap.github.io/tutorial.html.
"""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import sys

EXTENSIONS = {".jpg", ".jpeg", ".png"}
def inventory(directory):
    paths = sorted(p for p in directory.rglob("*") if p.is_file() and p.suffix.lower() in EXTENSIONS)
    records, hashes = [], set()
    for path in paths:
        if path.is_symlink():
            raise ValueError("Symbolic link in image dataset")
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        if digest in hashes:
            raise ValueError("Duplicate photograph bytes: "+str(path.relative_to(directory)))
        hashes.add(digest)
        records.append({"file":path.relative_to(directory).as_posix(),"bytes":path.stat().st_size,"sha256":digest})
    return records

def parse_model(directory):
    # COLMAP TXT image rows alternate camera pose and feature observations.
    lines = [line for line in (directory/"images.txt").read_text().splitlines() if not line.startswith("#")]
    poses = []
    if len(lines)%2:
        raise ValueError("Malformed COLMAP image rows")
    for line in lines[::2]:
        parts = line.split(maxsplit=9)
        if len(parts)!=10:
            raise ValueError("Invalid camera pose")
        if not all(math.isfinite(float(x)) for x in parts[1:8]):
            raise ValueError("Nonfinite camera pose")
        poses.append(parts[9])
    errors, tracks = [], []
    for line in (directory/"points3D.txt").read_text().splitlines():
        if line.startswith("#") or not line.strip():
            continue
        p=line.split()
        if len(p)<10 or (len(p)-8)%2:
            raise ValueError("Invalid COLMAP point track")
        xyz=[float(v) for v in p[1:4]]
        error=float(p[7])
        if not all(math.isfinite(v) for v in xyz+[error]) or error<0:
            raise ValueError("Invalid reconstructed point")
        errors.append(error)
        tracks.append((len(p)-8)//2)
    return {"registered_images":len(set(poses)),"image_names":poses,"points":len(errors),
            "mean_reprojection_error_px":sum(errors)/len(errors) if errors else None,
            "mean_track_length":sum(tracks)/len(tracks) if tracks else None}

def gpu_flag(help_text, candidates):
    for name in candidates:
        if "--"+name in help_text:
            return "--"+name
    raise RuntimeError("Cannot identify CPU option in installed COLMAP")

def main(argv=None):
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("images",type=Path)
    p.add_argument("output",type=Path)
    p.add_argument("--audit-only",action="store_true")
    p.add_argument("--colmap",default="colmap")
    p.add_argument("--max-images",type=int,default=300)
    args=p.parse_args(argv)
    images=args.images.resolve(); output=args.output.resolve()
    if not images.is_dir() or output==images or images in output.parents or output in images.parents:
        p.error("Use an existing photo directory and a separate output directory")
    if output.exists() and any(output.iterdir()):
        p.error("Choose an empty output folder; previous results are never overwritten")
    records=inventory(images)
    output.mkdir(parents=True,exist_ok=True)
    report={"scope":"Input audit only; photographic coverage and scale are not established",
            "image_count":len(records),"images":records,"metric_scale":"unknown",
            "status":"audit-only" if args.audit_only else "not-started"}
    def save():
        (output/"reconstruction-report.json").write_text(json.dumps(report,indent=2)+"\n")
    save()
    if args.audit_only:
        print("Inventoried",len(records),"unique image files; no reconstruction performed")
        return 0
    if not 3<=len(records)<=args.max_images:
        report["status"]="insufficient-or-excessive-input";save()
        raise RuntimeError("Need at least 3 overlapping photos (default maximum 300); more views are normally needed for a campus")
    executable=shutil.which(args.colmap)
    if not executable:
        report["status"]="colmap-unavailable";save()
        raise RuntimeError("Install free COLMAP and make it available on PATH")
    env=dict(os.environ,QT_QPA_PLATFORM="offscreen")
    def help_for(cmd):
        r=subprocess.run([executable,cmd,"-h"],env=env,capture_output=True,text=True,timeout=30)
        return r.stdout+r.stderr
    def run(cmd,*options):
        with (output/(cmd+".log")).open("a") as log:
            log.write("\n"+json.dumps([cmd,*map(str,options)])+"\n");log.flush()
            subprocess.run([executable,cmd,*map(str,options)],env=env,stdout=log,stderr=subprocess.STDOUT,check=True)
    try:
        # Use an explicit allowlist, not incidental non-photo files in the folder.
        image_list=output/"images.txt"
        image_list.write_text("\n".join(r["file"] for r in records)+"\n")
        db=output/"database.db"; sparse=output/"sparse"; sparse.mkdir()
        extract=gpu_flag(help_for("feature_extractor"),["FeatureExtraction.use_gpu","SiftExtraction.use_gpu"])
        match=gpu_flag(help_for("exhaustive_matcher"),["FeatureMatching.use_gpu","SiftMatching.use_gpu"])
        run("feature_extractor","--database_path",db,"--image_path",images,"--image_list_path",image_list,extract,"0")
        run("exhaustive_matcher","--database_path",db,match,"0")
        run("mapper","--database_path",db,"--image_path",images,"--output_path",sparse)
        candidates=[]
        for model in sorted(sparse.iterdir()):
            if not model.is_dir() or not (model/"images.bin").exists():
                continue
            txt=output/("model-"+model.name);txt.mkdir()
            run("model_converter","--input_path",model,"--output_path",txt,"--output_type","TXT")
            stats=parse_model(txt)
            candidates.append((model,stats))
        if not candidates:
            raise RuntimeError("No registered reconstruction; inspect overlap and matching logs")
        best,stats=max(candidates,key=lambda item:(item[1]["registered_images"],item[1]["points"]))
        report.update({"components":[s for _,s in candidates],"selected_component":best.name,
                       "selected":stats,"registration_fraction":stats["registered_images"]/len(records),
                       "scope":"Sparse SfM in arbitrary similarity coordinates; no dense surface, metric scale, or accuracy certification"})
        if stats["registered_images"]<3 or stats["points"]==0:
            raise RuntimeError("Selected component lacks sufficient registered views or points")
        run("model_converter","--input_path",best,"--output_path",output/"sparse.ply","--output_type","PLY")
        if not (output/"sparse.ply").stat().st_size:
            raise RuntimeError("Empty point-cloud export")
        report["status"]="sparse-exported"
    except Exception as error:
        report["status"]="failed";report["error"]=str(error);save();raise
    save()
    print(json.dumps({k:v for k,v in report.items() if k!="images"},indent=2))
    return 0
if __name__=="__main__":
    sys.exit(main())
