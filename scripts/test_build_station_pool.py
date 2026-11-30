import unittest
from build_station_pool import build

class BuildTests(unittest.TestCase):
    def test_empty_rejected(self):
        with self.assertRaises(ValueError):
            build([])
    def test_unverified_rejected(self):
        with self.assertRaises(ValueError):
            build([{"eligible": False}])
    def test_partial_coverage(self):
        row = dict(type="捷運", station_id="test", name="測試", lat=22.6, lon=120.3, eligible=True, evidence="fixture")
        result = build([row, row])
        self.assertEqual(result["counts"]["捷運"], 1)
        self.assertEqual(result["counts"]["公車"], 0)
        self.assertEqual(len(result["counts"]), 8)
