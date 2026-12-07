#!/usr/bin/env python3
"""Draw the page's icon: the crab holding two dumbbells overhead, on the page's dark paper.

One drawing, on a grid of 31 squares, written three ways:

    deploy/claudebod/apple-touch-icon.png   180 x 180, square (iOS rounds it)
    deploy/claudebod/favicon.png            64 x 64, rounded, for anything that will not take an SVG icon
    deploy/claudebod/index.html             the <link rel="icon"> line, an SVG in a data: URL

    python3 claudebod/tools/icons.py

The same pose is the mark in the page's bar (scene "reps" in deploy/claudebod/crab.js, at rest), drawn there
with thinner arms because it has more pixels to spend. Change the squares below and run this; nothing here is
drawn by hand anywhere else. No libraries: the PNGs are written with zlib.
"""
import os
import struct
import zlib

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "deploy", "claudebod")

N = 31                                   # the grid
PAPER, CRAB, IRON, EYE = "#0b132b", "#ef8532", "#e9ece6", "#070e23"   # the page's --paper and --on-bright
BX, BY = 4, 10                           # the body's top left corner; it is 23 x 13

# (colour, x, y, w, h), back to front
ART = [(CRAB, BX, BY, 23, 13)]
ART += [(CRAB, BX + dx, BY + 13, 2, 4) for dx in (0, 3, 18, 21)]            # legs
ART += [(EYE, BX + 5, BY + 4, 3, 3), (EYE, BX + 16, BY + 4, 3, 3)]          # eyes
for ax in (BX + 2, BX + 19):                                                # an arm and its dumbbell, twice
    ART += [(CRAB, ax, BY - 3, 2, 3),                                       # arm
            (IRON, ax - 4, BY - 7, 2, 5), (IRON, ax + 4, BY - 7, 2, 5),     # plates
            (IRON, ax - 2, BY - 5, 6, 1),                                   # handle
            (CRAB, ax, BY - 6, 2, 3)]                                       # the claw round it


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def png(path, w, h, px):
    """px: rows of (r, g, b, a)"""
    raw = b"".join(b"\x00" + bytes(v for p in row for v in p) for row in px)

    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xffffffff)

    with open(path, "wb") as f:
        f.write(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)) +
                chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b""))


def raster(size, unit, radius):
    """the tile at `unit` pixels a square, centred in a size x size picture; radius in pixels (0: square, full bleed)"""
    side = N * unit
    off = (size - side) // 2
    bg = rgb(PAPER) + (255,)
    px = [[bg if radius == 0 else (0, 0, 0, 0) for _ in range(size)] for _ in range(size)]
    if radius:
        ss = 4                                                             # corners smoothed by sampling each pixel 16 times
        for y in range(side):
            for x in range(side):
                hit = 0
                for j in range(ss):
                    for i in range(ss):
                        fx, fy = x + (i + .5) / ss, y + (j + .5) / ss
                        cx = min(max(fx, radius), side - radius)
                        cy = min(max(fy, radius), side - radius)
                        hit += (fx - cx) ** 2 + (fy - cy) ** 2 <= radius * radius
                if hit:
                    px[off + y][off + x] = rgb(PAPER) + (round(255 * hit / (ss * ss)),)
    for colour, x, y, w, h in ART:
        c = rgb(colour) + (255,)
        for yy in range(y * unit, (y + h) * unit):
            for xx in range(x * unit, (x + w) * unit):
                px[off + yy][off + xx] = c
    return px


def svg():
    by = {}
    for colour, x, y, w, h in ART:
        by.setdefault(colour, []).append("M%d %dh%dv%dh-%dz" % (x, y, w, h, w))
    # one path per colour, in the order the colours first appear; the eyes share the paper's colour and must come after the body
    order = []
    for colour, *_ in ART:
        if colour not in order:
            order.append(colour)
    paths = []
    for colour in order:
        if colour == EYE:
            continue
        paths.append("<path fill='%s' d='%s'/>" % (colour, "".join(by[colour])))
    paths.append("<path fill='%s' d='%s'/>" % (EYE, "".join(by[EYE])))
    # the claws are drawn over the handles, so the crab's colour is painted once more on top
    claws = "".join("M%d %dh%dv%dh-%dz" % (x, y, w, h, w) for colour, x, y, w, h in ART if colour == CRAB and y < BY - 3)
    paths.append("<path fill='%s' d='%s'/>" % (CRAB, claws))
    s = ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 %d %d'><rect width='%d' height='%d' rx='6' fill='%s'/>"
         "<g shape-rendering='crispEdges'>%s</g></svg>") % (N, N, N, N, PAPER, "".join(paths))
    return s.replace("#", "%23").replace("<", "%3C").replace(">", "%3E")


png(os.path.join(OUT, "apple-touch-icon.png"), 180, 180, raster(180, 5, 0))
png(os.path.join(OUT, "favicon.png"), 64, 64, raster(64, 2, 12))

page = os.path.join(OUT, "index.html")
with open(page, encoding="utf-8") as f:
    s = f.read()
a = s.index('<link rel="icon" href="data:image/svg+xml,')
b = s.index("\n", a)
s = s[:a] + '<link rel="icon" href="data:image/svg+xml,' + svg() + '">' + s[b:]
with open(page, "w", encoding="utf-8") as f:
    f.write(s)
print("icons: apple-touch-icon.png 180, favicon.png 64, and the SVG icon line in index.html")
