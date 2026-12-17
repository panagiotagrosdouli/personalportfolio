import tempfile
import unittest
from pathlib import Path
from reconstruct import inventory, parse_model, gpu_flag

class ReconstructionInputTests(unittest.TestCase):
    def test_inventory_and_duplicate_rejection(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            (root/"a.jpg").write_bytes(b"first")
            (root/"b.png").write_bytes(b"second")
            (root/"notes.txt").write_text("not a photo")
            self.assertEqual(len(inventory(root)),2)
            (root/"duplicate.jpg").write_bytes(b"first")
            with self.assertRaisesRegex(ValueError,"Duplicate"):
                inventory(root)
    def test_colmap_text_statistics(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            (root/"images.txt").write_text("# headers\n1 1 0 0 0 0 0 0 1 photo one.jpg\n10 20 1\n2 1 0 0 0 1 0 0 1 b.jpg\n\n3 1 0 0 0 2 0 0 1 c.jpg\n10 20 1\n")
            (root/"points3D.txt").write_text("# points\n1 1 2 3 255 0 0 0.3 1 0 2 0 3 0\n2 2 4 6 0 255 0 0.7 1 1 2 1\n")
            stats=parse_model(root)
            self.assertEqual(stats["registered_images"],3)
            self.assertEqual(stats["points"],2)
            self.assertAlmostEqual(stats["mean_reprojection_error_px"],.5)
            self.assertAlmostEqual(stats["mean_track_length"],2.5)
            (root/"points3D.txt").write_text("1 nan 2 3 0 0 0 .1 1 0 2 0\n")
            with self.assertRaisesRegex(ValueError,"Invalid reconstructed point"):
                parse_model(root)
    def test_cpu_option_compatibility(self):
        self.assertEqual(gpu_flag("--FeatureExtraction.use_gpu",["FeatureExtraction.use_gpu","SiftExtraction.use_gpu"]),"--FeatureExtraction.use_gpu")
        self.assertEqual(gpu_flag("--SiftExtraction.use_gpu",["FeatureExtraction.use_gpu","SiftExtraction.use_gpu"]),"--SiftExtraction.use_gpu")
        with self.assertRaises(RuntimeError):
            gpu_flag("",["FeatureExtraction.use_gpu"])
if __name__=="__main__":
    unittest.main()
