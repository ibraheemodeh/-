#!/usr/bin/env python3
"""Generate original 192px and 512px Traffic Twist app icons (stdlib only)."""
from pathlib import Path
import struct
import sys
import zlib


def rounded(x, y, x1, y1, x2, y2, radius):
    dx = max(x1 + radius - x, 0, x - (x2 - radius))
    dy = max(y1 + radius - y, 0, y - (y2 - radius))
    return dx * dx + dy * dy <= radius * radius and x1 <= x <= x2 and y1 <= y <= y2


def paint(x, y):
    col = (8, 37, 56)
    if rounded(x, y, .04, .04, .96, .96, .19):
        col = (13, 70, 97)
    if abs(x + y - 1.06) < .21 and .04 < x < .96 and .04 < y < .96:
        col = (33, 120, 149)
    if abs(x + y - 1.06) < .029 and .07 < x < .94 and .07 < y < .94:
        col = (255, 231, 144)
    if rounded(x, y, .15, .28, .85, .76, .13):
        col = (30, 220, 172)
    if rounded(x, y, .21, .33, .79, .55, .047):
        col = (199, 246, 255)
    if .24 < x < .76 and .35 < y < .53 and any(abs(x - k) < .008 for k in (.35, .48, .61)):
        col = (31, 112, 145)
    if rounded(x, y, .22, .62, .34, .71, .023) or rounded(x, y, .66, .62, .78, .71, .023):
        col = (255, 247, 168)
    if ((x - .3) ** 2 + (y - .78) ** 2 < .063 ** 2 or
        (x - .7) ** 2 + (y - .78) ** 2 < .063 ** 2):
        col = (13, 34, 51)
    return col


def chunk(kind, data):
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data) & 0xffffffff)


def generate(size, path):
    scanlines = bytearray()
    for y in range(size):
        scanlines.append(0)
        for x in range(size):
            scanlines.extend(paint((x + .5) / size, (y + .5) / size))
    payload = b"\x89PNG\r\n\x1a\n"
    payload += chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0))
    payload += chunk(b"IDAT", zlib.compress(scanlines, 9))
    payload += chunk(b"IEND", b"")
    path.write_bytes(payload)


if __name__ == "__main__":
    site = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(".")
    icons = site / "icons"
    icons.mkdir(parents=True, exist_ok=True)
    for dimension in (192, 512):
        generate(dimension, icons / f"traffic-twist-{dimension}.png")
    print("Created original 192px and 512px game icons in", icons)
