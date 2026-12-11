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

    def test_missing_category(self):
        rows = reports()
        del rows[0]["scores"]["seo"]
        self.assertFalse(perfect_lighthouse_target(rows))

    def test_invalid_budget(self):
        for value in (float("nan"), float("inf"), -1, 200.01, None, True):
            rows = reports()
            rows[0]["lab_metrics"]["total-blocking-time"] = value
            self.assertFalse(perfect_lighthouse_target(rows))

    def test_boolean_score(self):
        rows = reports()
        rows[0]["scores"]["accessibility"] = True
        self.assertFalse(perfect_lighthouse_target(rows))


if __name__ == "__main__":
    unittest.main()
