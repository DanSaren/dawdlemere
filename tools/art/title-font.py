"""Redraws the capital T of Jacquard 12, whose original is easily read as a C.

    python3 tools/art/title-font.py jacquard-12.woff2 src/assets/fonts/DawdlemereTitle.woff2

Needs fonttools and brotli. Only to be run again when the font itself changes;
the result is part of the repository. Font under the OFL, see licenses/.
"""
import sys

from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

UNIT = 60
T = """
.##########.#.
####.##.#####.
#....##.#...##
.....##.#.....
.....##.#.....
.....##.#.....
.....##.#.....
.....##.#.....
.....##.#.....
..#..##.#.....
.#####.#......
...####.......
""".split()

font = TTFont(sys.argv[1])
name = font.getBestCmap()[ord("T")]
pen = TTGlyphPen(None)
for row, line in enumerate(T):
    top = (len(T) - row) * UNIT
    x = 0
    while x < len(line):
        run = 0
        while x + run < len(line) and line[x + run] == "#":
            run += 1
        if run:
            left, right = (x + 0) * UNIT, (x + run) * UNIT
            pen.moveTo((left, top - UNIT))
            pen.lineTo((left, top))
            pen.lineTo((right, top))
            pen.lineTo((right, top - UNIT))
            pen.closePath()
        x += max(run, 1)
font["glyf"][name] = pen.glyph()
font["hmtx"][name] = (len(T[0]) * UNIT + UNIT, 0)
for record in font["name"].names:
    if record.nameID in (1, 3, 4, 6, 16):
        record.string = record.toUnicode().replace("Jacquard 12", "Dawdlemere Title").replace("Jacquard12", "DawdlemereTitle")
font.flavor = "woff2"
font.save(sys.argv[2])
