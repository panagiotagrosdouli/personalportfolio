import unittest
from launch_score_gate import BUDGETS, CATEGORIES, SURFACES, perfect_lighthouse_target


def reports():
    return [{"surface": surface, "preset": preset,
             "scores": dict.fromkeys(CATEGORIES, 1.0),
             "lab_metrics": dict(BUDGETS)}
            for surface, preset in sorted(SURFACES)]


class LaunchScoreGateTests(unittest.TestCase):
    def test_exact_target(self):
        self.assertTrue(perfect_lighthouse_target(reports()))

    def test_no_rounding(self):
        rows = reports()
        rows[0]["scores"]["performance"] = .999
        self.assertFalse(perfect_lighthouse_target(rows))

    def test_missing_and_duplicate(self):
        self.assertFalse(perfect_lighthouse_target(reports()[:-1]))
        rows = reports()
        rows[1] = rows[0]
        self.assertFalse(perfect_lighthouse_target(rows))

    def test_guided_preview_is_still_required_but_is_not_a_launch_budget(self):
        rows = reports()
        guided = next(row for row in rows if row["surface"] == "guided-preview")
        guided["scores"]["performance"] = .39
        guided["lab_metrics"]["largest-contentful-paint"] = 9000
        guided["lab_metrics"]["total-blocking-time"] = 9000
        self.assertTrue(perfect_lighthouse_target(rows))
        self.assertFalse(perfect_lighthouse_target([row for row in rows if row["surface"] != "guided-preview"]))

    def test_missing_category(self):
        rows = reports()
        del rows[0]["scores"]["seo"]
        self.assertFalse(perfect_lighthouse_target(rows))

    def test_invalid_budget(self):
        for value in (float("nan"), float("inf"), -1, 200.01, None, True):
            rows = reports()
            rows[0]["lab_metrics"]["total-blocking-time"] = value
            self.assertFalse(perfect_lighthouse_target(rows))

    def test_all_repeats_are_required(self):
        rows = [dict(row, repeat=i) for i in (1, 2) for row in reports()]
        self.assertTrue(perfect_lighthouse_target(rows, 2))
        self.assertFalse(perfect_lighthouse_target(rows[:-1], 2))
        bad = [dict(row, scores=dict(row["scores"])) for row in rows]
        bad[-1]["scores"]["performance"] = .99
        self.assertFalse(perfect_lighthouse_target(bad, 2))
        rows[-1]["repeat"] = 1
        self.assertFalse(perfect_lighthouse_target(rows, 2))

    def test_malformed_identity(self):
        for value in ([], {}, 1, None):
            rows = reports()
            rows[0]["surface"] = value
            self.assertFalse(perfect_lighthouse_target(rows))
        rows = reports()
        rows[0]["repeat"] = True
        self.assertFalse(perfect_lighthouse_target(rows))

    def test_boolean_score(self):
        rows = reports()
        rows[0]["scores"]["accessibility"] = True
        self.assertFalse(perfect_lighthouse_target(rows))


if __name__ == "__main__":
    unittest.main()
