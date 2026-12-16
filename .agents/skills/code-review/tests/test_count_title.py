import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from scripts.count_title import count_units  # noqa: E402


class CountTitleTestCase(unittest.TestCase):
    def test_mixed_title(self) -> None:
        self.assertEqual(count_units("移除 View 快照版本字段，统一按 end_time 选择快照"), 17)

    def test_identifiers_numbers_and_punctuation(self) -> None:
        self.assertEqual(count_units("V4 data_label 2026 TraceID"), 4)
        self.assertEqual(count_units("action.id、view.id / unify-query"), 6)
        self.assertEqual(count_units("，。 _ -  "), 0)

    def test_limit(self) -> None:
        body: str = "字" * 19 + " data_label"
        self.assertEqual(count_units(body), 20)
        self.assertEqual(count_units(body + "值"), 21)
