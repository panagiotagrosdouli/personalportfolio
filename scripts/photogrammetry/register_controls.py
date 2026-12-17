#!/usr/bin/env python3
"""Fit a proper similarity transform from SfM coordinates to measured ENU.
Controls and independent check points must be supplied, not inferred from OSM.
JSON: {"controls":[{"id":"a","source":[...],"enu_m":[...]}], "checks":[...]}.
Writes a report only; no automatic registration of the simulation or asset."""
import argparse
import json
from pathlib import Path
import numpy as np

def register(data):
    controls, checks = data["controls"], data["checks"]
    if len(controls)<3 or len(checks)<1:
        raise ValueError("Need at least three noncollinear controls and independent checks")
    ids=[p["id"] for p in controls+checks]
    if len(ids)!=len(set(ids)):
        raise ValueError("Control/check IDs must be disjoint")
    def array(rows, key):
        a=np.asarray([p[key] for p in rows],dtype=float)
        if a.shape!=(len(rows),3) or not np.isfinite(a).all():
            raise ValueError("Expected finite 3D coordinates")
        return a
    x,y=array(controls,"source"),array(controls,"enu_m")
    a,b=x-x.mean(0),y-y.mean(0)
    if np.linalg.matrix_rank(a)<2 or np.linalg.matrix_rank(b)<2:
        raise ValueError("Collinear control points")
    u,d,vt=np.linalg.svd(a.T@b)
    sign=np.ones(3)
    if np.linalg.det(vt.T@u.T)<0:sign[-1]=-1
    r=vt.T@np.diag(sign)@u.T
    scale=float((d*sign).sum()/np.sum(a*a))
    if not np.isfinite(scale) or scale<=0:raise ValueError("Invalid scale")
    t=y.mean(0)-scale*r@x.mean(0)
    def residual(rows):
        p,q=array(rows,"source"),array(rows,"enu_m")
        v=scale*(p@r.T)+t-q
        distances=np.linalg.norm(v,axis=1)
        return {"rmse_m":float(np.sqrt(np.mean(distances**2))),"max_m":float(distances.max()),"errors_m":[{"id":row["id"],"error_m":float(e)} for row,e in zip(rows,distances)]}
    return {"scope":"Similarity fit to supplied controls; check-point errors are not a survey certification","coordinate_frame":"ENU metres","scale":scale,"rotation":r.tolist(),"translation_m":t.tolist(),"controls":residual(controls),"held_out_checks":residual(checks)}
if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("input",type=Path);p.add_argument("output",type=Path)
    args=p.parse_args()
    result=register(json.loads(args.input.read_text()))
    with args.output.open("x") as f:json.dump(result,f,indent=2)
