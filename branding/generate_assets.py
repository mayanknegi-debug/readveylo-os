#!/usr/bin/env python3
"""
Generate ReadVeylo OS branding & Plymouth assets (pure Python + zlib/struct, zero third-party deps).
Outputs crisp ReadVeylo mark PNGs, SVG mark, Plymouth boot splash sprites, and 1920x1080 wallpapers.
"""
import math
import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

READVEYLO_MARK_SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" fill="none">
  <rect width="32" height="32" rx="7" fill="#121418" />
  <path d="M4 6h5.5l6.5 15.5L22.5 6H28l-10 21a2.2 2.2 0 0 1-4 0L4 6z" fill="#ffffff" />
  <path d="M16 16.8L19.8 8h-7.6L16 16.8z" fill="#3b82f6" />
</svg>
"""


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


def point_in_poly(x: float, y: float, poly: list[tuple[float, float]]) -> bool:
    inside = False
    n = len(poly)
    j = n - 1
    for i in range(n):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / ((yj - yi) or 1e-12) + xi):
            inside = not inside
        j = i
    return inside


def inside_rounded_rect(x: float, y: float, size: float, radius: float) -> bool:
    if x < 0 or y < 0 or x >= size or y >= size:
        return False
    cx = min(max(x, radius), size - radius)
    cy = min(max(y, radius), size - radius)
    return math.hypot(x - cx, y - cy) <= radius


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
                alpha = max(0, min(255, int(255 * (1.0 - (dist - (radius - 0.6)) / 1.2))))
            row.extend((r, g, b, alpha))
        rows.append(bytes(row))
    write_png(path, size, size, rows)


def make_mark_png(path: str, size: int) -> None:
    """Render anti-aliased ReadVeylo geometric 'V' badge matching readveylo-mark.svg."""
    scale = size / 32.0
    outer_v = [(4.0, 6.0), (9.5, 6.0), (16.0, 21.5), (22.5, 6.0), (28.0, 6.0), (18.2, 27.0), (13.8, 27.0)]
    inner_cobalt = [(12.2, 8.0), (19.8, 8.0), (16.0, 16.8)]
    sub = 4
    inv_sub2 = 1.0 / (sub * sub)
    offsets = [(i + 0.5) / sub for i in range(sub)]

    rows = []
    for py in range(size):
        row = bytearray()
        for px in range(size):
            acc_r = acc_g = acc_b = acc_a = 0.0
            for oy in offsets:
                vy = (py + oy) / scale
                for ox in offsets:
                    vx = (px + ox) / scale
                    if not inside_rounded_rect(vx, vy, 32.0, 7.0):
                        continue
                    if point_in_poly(vx, vy, inner_cobalt):
                        sr, sg, sb = 59, 130, 246  # #3b82f6
                    elif point_in_poly(vx, vy, outer_v):
                        sr, sg, sb = 255, 255, 255  # #ffffff
                    else:
                        # Slight 1px dark-slate rim #283040 on outer edge, #121418 core
                        if not inside_rounded_rect(vx - 0.8 if vx > 16 else vx + 0.8, vy - 0.8 if vy > 16 else vy + 0.8, 32.0, 6.4):
                            sr, sg, sb = 40, 48, 64
                        else:
                            sr, sg, sb = 18, 20, 24
                    acc_r += sr
                    acc_g += sg
                    acc_b += sb
                    acc_a += 255.0
            if acc_a > 0:
                r = int(round(acc_r / (acc_a / 255.0) if acc_a > 0 else 0))
                g = int(round(acc_g / (acc_a / 255.0) if acc_a > 0 else 0))
                b = int(round(acc_b / (acc_a / 255.0) if acc_a > 0 else 0))
                a = int(round(acc_a * inv_sub2))
            else:
                r = g = b = a = 0
            row.extend((min(255, r), min(255, g), min(255, b), min(255, a)))
        rows.append(bytes(row))
    write_png(path, size, size, rows)


def make_wallpaper_png(path: str, width: int = 1920, height: int = 1080, dark: bool = True) -> None:
    """
    Generate calm, low-clutter ReadVeylo OS wallpaper in Deep Slate (#0f1218) or Warm Alabaster (#faf9f6)
    with a subtle cobalt ambiance and subtle geometric 'V' center watermark.
    """
    spacing = 32
    watermark_outer = [(4.0, 6.0), (9.5, 6.0), (16.0, 21.5), (22.5, 6.0), (28.0, 6.0), (18.2, 27.0), (13.8, 27.0)]
    watermark_core = [(12.2, 8.0), (19.8, 8.0), (16.0, 16.8)]

    wm_scale = 8.5
    wm_w = 32.0 * wm_scale
    wm_x0 = (width - wm_w) / 2.0
    wm_y0 = (height - wm_w) / 2.0

    # Base and dot palette
    base_rgb = (15, 18, 24) if dark else (250, 249, 246)
    glow_rgb = (29, 78, 216) if dark else (147, 197, 253)
    dot_rgb = (36, 44, 61) if dark else (222, 219, 212)

    cx = width * 0.5
    cy = height * 0.48
    max_r = math.hypot(width * 0.52, height * 0.52)

    rows = []
    for y in range(height):
        row = bytearray(width * 4)
        dy_c = (y - cy) / max_r
        in_dot_y = (y % spacing == 16)
        in_wm_y = wm_y0 <= y < wm_y0 + wm_w
        wy = (y - wm_y0) / wm_scale if in_wm_y else -1.0

        for x in range(width):
            dx_c = (x - cx) / max_r
            dist = math.sqrt(dx_c * dx_c + dy_c * dy_c)
            glow = max(0.0, 1.0 - dist * 1.15)
            glow = (glow * glow) * (0.14 if dark else 0.06)

            r = base_rgb[0] + (glow_rgb[0] - base_rgb[0]) * glow
            g = base_rgb[1] + (glow_rgb[1] - base_rgb[1]) * glow
            b = base_rgb[2] + (glow_rgb[2] - base_rgb[2]) * glow

            if in_dot_y and (x % spacing == 16):
                blend = 0.55
                r = r * (1 - blend) + dot_rgb[0] * blend
                g = g * (1 - blend) + dot_rgb[1] * blend
                b = b * (1 - blend) + dot_rgb[2] * blend

            if in_wm_y and (wm_x0 <= x < wm_x0 + wm_w):
                wx = (x - wm_x0) / wm_scale
                if point_in_poly(wx, wy, watermark_core):
                    alpha = 0.10 if dark else 0.08
                    r = r * (1 - alpha) + 59 * alpha
                    g = g * (1 - alpha) + 130 * alpha
                    b = b * (1 - alpha) + 246 * alpha
                elif point_in_poly(wx, wy, watermark_outer):
                    alpha = 0.045 if dark else 0.055
                    target = 255 if dark else 18
                    r = r * (1 - alpha) + target * alpha
                    g = g * (1 - alpha) + target * alpha
                    b = b * (1 - alpha) + target * alpha

            idx = x * 4
            row[idx] = max(0, min(255, int(r)))
            row[idx + 1] = max(0, min(255, int(g)))
            row[idx + 2] = max(0, min(255, int(b)))
            row[idx + 3] = 255
        rows.append(bytes(row))
    write_png(path, width, height, rows)


def main() -> None:
    svg_path = os.path.join(ROOT, "branding", "logo", "readveylo-mark.svg")
    os.makedirs(os.path.dirname(svg_path), exist_ok=True)
    with open(svg_path, "w", encoding="utf-8", newline="\n") as f:
        f.write(READVEYLO_MARK_SVG)

    for sz in (32, 48, 64, 128, 256):
        make_mark_png(os.path.join(ROOT, "branding", "logo", f"readveylo-mark-{sz}.png"), sz)

    # Plymouth sprites
    make_mark_png(os.path.join(ROOT, "boot", "plymouth", "logo.png"), 128)
    make_dot_png(os.path.join(ROOT, "boot", "plymouth", "dot.png"), 10, (59, 130, 246))
    make_dot_png(os.path.join(ROOT, "boot", "plymouth", "dot-dim.png"), 10, (62, 74, 97))

    # Wallpapers
    make_wallpaper_png(os.path.join(ROOT, "branding", "wallpaper", "readveylo-dark.png"), 1920, 1080, dark=True)
    make_wallpaper_png(os.path.join(ROOT, "branding", "wallpaper", "readveylo-light.png"), 1920, 1080, dark=False)
    print("Generated ReadVeylo OS branding and Plymouth assets.")


if __name__ == "__main__":
    main()
