import unittest
from station_validation import normalize, MODES

def row(**kw):
    # Synthetic fixture only, never published as a real station.
    return dict(dict(type="公車",station_id="fixture",name="測試",lat=22.6,lon=120.3,eligible=True,evidence="fixture"),**kw)

class ValidationTests(unittest.TestCase):
    def test_all_modes(self):
        self.assertEqual(len(normalize([row(type=m) for m in MODES])),8)
    def test_fail_closed(self):
        self.assertEqual(normalize([row(eligible=False),row(evidence=""),row(eligible=1)]),[])
    def test_deduplicate(self):
        self.assertEqual(len(normalize([row(),row()])),1)
    def test_conflict(self):
        with self.assertRaises(ValueError): normalize([row(),row(name="different")])
    def test_invalid(self):
        for r in [row(lat=float("nan")),row(lon=0),row(type="unknown"),row(station_id="")]:
            with self.assertRaises(ValueError): normalize([r])

if __name__ == "__main__":
    unittest.main()
