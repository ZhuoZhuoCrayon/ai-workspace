#!/usr/bin/env python3
"""统计去掉类型前缀和单据后缀后的 PR 标题正文。"""

import argparse
import re

UNIT = re.compile(
    r"[\u3400-\u4dbf\u4e00-\u9fff\U00020000-\U0002ee5f\U00030000-\U0003347f]"
    r"|[a-zA-Z0-9]+(?:_+[a-zA-Z0-9]+)*"
)


def count_units(body: str) -> int:
    """每个汉字或连续标识符计一个单位。"""
    return len(UNIT.findall(body))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("body", help="标题正文")
    print(count_units(parser.parse_args().body))
