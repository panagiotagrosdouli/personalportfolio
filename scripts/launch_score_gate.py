"""Fail closed on missing, duplicate, or imperfect Lighthouse evidence."""
from math import isfinite

SURFACES = {(surface, preset) for surface in ("entry", "professional")
            for preset in ("mobile", "desktop")}
CATEGORIES = ("performance", "accessibility", "best-practices", "seo")
BUDGETS = {"largest-contentful-paint": 2500,
           "cumulative-layout-shift": 0.1, "total-blocking-time": 200}


def numeric(value):
    return type(value) in (int, float) and isfinite(value)


def perfect_lighthouse_target(runs):
    if not isinstance(runs, list) or len(runs) != len(SURFACES):
        return False
    seen = set()
    for run in runs:
        if not isinstance(run, dict):
            return False
        pair = (run.get("surface"), run.get("preset"))
        if pair not in SURFACES or pair in seen:
            return False
        seen.add(pair)
        scores, metrics = run.get("scores"), run.get("lab_metrics")
        if not isinstance(scores, dict) or not isinstance(metrics, dict):
            return False
        for key in CATEGORIES:
            value = scores.get(key)
            if not numeric(value) or value != 1.0:
                return False
        for key, limit in BUDGETS.items():
            value = metrics.get(key)
            if not numeric(value) or not 0 <= value <= limit:
                return False
    return seen == SURFACES
