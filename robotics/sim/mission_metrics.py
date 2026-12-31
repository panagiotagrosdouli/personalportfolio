"""Evaluate a recorded ground-truth CSV: t,x,y (seconds, metres)."""
import argparse
import csv
import json
import math
from pathlib import Path

def evaluate(samples, goal, tolerance=0.25):
    if len(samples) < 2 or not all(math.isfinite(v) for row in samples for v in row):
        raise ValueError("At least two finite samples required")
    if any(b[0] <= a[0] for a,b in zip(samples,samples[1:])):
        raise ValueError("Timestamps must be strictly increasing")
    if not all(math.isfinite(v) for v in (*goal,tolerance)) or tolerance <= 0:
        raise ValueError("Invalid goal or tolerance")
    distance = math.hypot(samples[-1][1]-goal[0],samples[-1][2]-goal[1])
    return {"samples":len(samples),"duration_s":samples[-1][0]-samples[0][0],
            "path_length_m":sum(math.hypot(b[1]-a[1],b[2]-a[2]) for a,b in zip(samples,samples[1:])),
            "final_goal_error_m":distance,"goal_tolerance_m":tolerance,
            "final_position_within_tolerance":distance <= tolerance,
            "collision_count":None,"navigation_action_status":None}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("csv",type=Path)
    p.add_argument("--goal",nargs=2,type=float,required=True)
    p.add_argument("--tolerance",type=float,default=0.25)
    a=p.parse_args()
    with a.csv.open(newline="") as f:
        samples=[tuple(float(row[k]) for k in ("t","x","y")) for row in csv.DictReader(f)]
    print(json.dumps(evaluate(samples,a.goal,a.tolerance),indent=2,allow_nan=False))

if __name__=="__main__":
    main()
