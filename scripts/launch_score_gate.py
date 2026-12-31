"""Fail closed on missing, duplicate, or imperfect Lighthouse evidence."""
from math import isfinite

SURFACES = {(surface, preset) for surface in ("entry", "professional", "guided-preview")
            for preset in ("mobile", "desktop")}
# The guided preview is an optional, user-requested WebGL workload. Keep its
# accessibility, best-practices and SEO checks strict, while applying launch
# performance budgets to the profile-first surfaces that load by default.
PERFORMANCE_SURFACES = {(surface, preset) for surface in ("entry", "professional")
                        for preset in ("mobile", "desktop")}
CATEGORIES = ("performance", "accessibility", "best-practices", "seo")
BUDGETS = {"largest-contentful-paint": 2500,
           "cumulative-layout-shift": 0.1, "total-blocking-time": 200}


def numeric(value):
    return type(value) in (int, float) and isfinite(value)


def perfect_lighthouse_target(runs, repeats=1):
    if type(repeats) is not int or repeats < 1:
        return False
    expected = {(surface, preset, repeat) for surface, preset in SURFACES
                for repeat in range(1, repeats + 1)}
    if not isinstance(runs, list) or len(runs) != len(expected):
        return False
    seen = set()
    for run in runs:
        if not isinstance(run, dict):
            return False
        surface, preset = run.get("surface"), run.get("preset")
        repeat = run.get("repeat", 1 if repeats == 1 else None)
        if not isinstance(surface, str) or not isinstance(preset, str) or type(repeat) is not int:
            return False
        pair = (surface, preset, repeat)
        if pair not in expected or pair in seen:
            return False
        seen.add(pair)
        scores, metrics = run.get("scores"), run.get("lab_metrics")
        if not isinstance(scores, dict) or not isinstance(metrics, dict):
            return False
        required_categories = CATEGORIES if (surface, preset) in PERFORMANCE_SURFACES else tuple(
            key for key in CATEGORIES if key != "performance"
        )
        for key in required_categories:
            value = scores.get(key)
            if not numeric(value) or value != 1.0:
                return False
        if (surface, preset) in PERFORMANCE_SURFACES:
            for key, limit in BUDGETS.items():
                value = metrics.get(key)
                if not numeric(value) or not 0 <= value <= limit:
                    return False
    return seen == expected
