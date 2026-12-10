#!/usr/bin/env python3
"""
Generate NEGI OS monochrome dot-matrix branding assets (pure Python, zero external deps).
Produces PNGs for Plymouth boot splash, desktop wallpaper, and brand emblem.
"""
import math
import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def write_png(path: str, width: int, height: int, rgba_rows: list[bytes]) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    raw = b"".join(b"\x00" + row for row in rgba_rows)
    compressed = zlib.compress(raw, level=6)

    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", crc)

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", compressed) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


def make_dot_png(path: str, size: int, rgb: tuple[int, int, int]) -> None:
    cx = (size - 1) / 2.0
    cy = (size - 1) / 2.0
    radius = (size / 2.0) - 0.8
    r, g, b = rgb
    rows = []
    for y in range(size):
        row = bytearray()
        for x in range(size):
            dist = math.hypot(x - cx, y - cy)
            if dist <= radius - 0.6:
                alpha = 255
            elif dist >= radius + 0.6:
                alpha = 0
            else:
                alpha = int(255 * (1.0 - (dist - (radius - 0.6)) / 1.2))
                alpha = max(0, min(255, alpha))
            row.extend((r, g, b, alpha))
        rows.append(bytes(row))
    write_png(path, size, size, rows)


def make_symbol_png(path: str, size: int = 256) -> None:
    """Original NEGI OS geometric dot-matrix 'N' emblem inside a 7x7 dot grid."""
    # 7x7 grid: 1 = bright white dot (#FFFFFF), 2 = dim structural dot (#383838), 0 = empty
    grid = [
        [2, 0, 2, 0, 2, 0, 2],
        [1, 0, 0, 0, 0, 0, 1],
        [1, 1, 0, 0, 0, 0, 1],
        [1, 0, 1, 0, 0, 0, 1],
        [1, 0, 0, 1, 0, 0, 1],
        [1, 0, 0, 0, 1, 1, 1],
        [2, 0, 2, 0, 2, 0, 2],
    ]
    buf = bytearray(size * size * 4)
    margin = size * 0.16
    step = (size - 2 * margin) / 6.0
    dot_r = size * 0.042

    for gy in range(7):
        for gx in range(7):
            cell = grid[gy][gx]
            if cell == 0:
                continue
            cx = margin + gx * step
            cy = margin + gy * step
            val = 255 if cell == 1 else 60
            x0 = max(0, int(cx - dot_r - 2))
            x1 = min(size - 1, int(cx + dot_r + 2))
            y0 = max(0, int(cy - dot_r - 2))
            y1 = min(size - 1, int(cy + dot_r + 2))
            for y in range(y0, y1 + 1):
                for x in range(x0, x1 + 1):
                    d = math.hypot(x - cx, y - cy)
                    if d <= dot_r + 0.8:
                        alpha = 255 if d <= dot_r - 0.6 else int(255 * max(0.0, 1.0 - (d - (dot_r - 0.6)) / 1.4))
                        idx = (y * size + x) * 4
                        buf[idx] = val
                        buf[idx + 1] = val
                        buf[idx + 2] = val
                        buf[idx + 3] = max(buf[idx + 3], alpha)

    rows = [bytes(buf[y * size * 4:(y + 1) * size * 4]) for y in range(size)]
    write_png(path, size, size, rows)


def make_wallpaper_png(path: str, width: int = 1920, height: int = 1080) -> None:
    """Minimal pure-black (#000000) wallpaper with subtle #171717 dot-matrix grid."""
    spacing = 24
    # Precompute one tile row pattern for speed
    tile_row_bytes = []
    for ty in range(spacing):
        row = bytearray(width * 4)
        # Background #000000, alpha 255
        for x in range(width):
            idx = x * 4
            row[idx] = 0
            row[idx + 1] = 0
            row[idx + 2] = 0
            row[idx + 3] = 255
            if ty == 0 and (x % spacing == 0):
                row[idx] = 28
                row[idx + 1] = 28
                row[idx + 2] = 28
        tile_row_bytes.append(bytes(row))

    rows = [tile_row_bytes[y % spacing] for y in range(height)]
    write_png(path, width, height, rows)


def main() -> None:
    make_dot_png(os.path.join(ROOT, "boot", "plymouth", "dot.png"), 12, (255, 255, 255))
    make_dot_png(os.path.join(ROOT, "boot", "plymouth", "dot-dim.png"), 10, (119, 119, 119))
    make_symbol_png(os.path.join(ROOT, "branding", "logo", "negi-os-symbol.png"), 256)
    make_wallpaper_png(os.path.join(ROOT, "branding", "wallpaper", "negi-dot-wallpaper.png"), 1920, 1080)
    print("Generated NEGI OS branding and Plymouth PNG assets.")


if __name__ == "__main__":
    main()
