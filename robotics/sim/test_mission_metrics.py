import unittest
from mission_metrics import evaluate

class MissionMetricsTest(unittest.TestCase):
    def test_known_path(self):
        r=evaluate([(0,0,0),(1,3,0),(2,3,4)],(3,4))
        self.assertEqual(r["path_length_m"],7)
        self.assertEqual(r["duration_s"],2)
        self.assertEqual(r["final_goal_error_m"],0)
        self.assertTrue(r["final_position_within_tolerance"])
        self.assertIsNone(r["collision_count"])
    def test_duplicate_time(self):
        with self.assertRaises(ValueError):
            evaluate([(0,0,0),(0,1,1)],(1,1))
    def test_missed_goal(self):
        self.assertFalse(evaluate([(0,0,0),(1,1,0)],(2,0))["final_position_within_tolerance"])

if __name__=="__main__":
    unittest.main()
