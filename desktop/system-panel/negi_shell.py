#!/usr/bin/env python3
"""
NEGI OS Desktop Shell (negi-shell)
Monochrome dot-matrix desktop environment for NEGI OS Experimental Build 0.1.
Developed by NEGI SOLTECH — Led and founded by Mayank Negi.
"""
import glob
import json
import math
import os
import shutil
import subprocess
import threading
import time
import urllib.request

import cairo
import gi

gi.require_version("Gtk", "3.0")
gi.require_version("Gdk", "3.0")
from gi.repository import Gdk, GLib, Gtk  # noqa: E402

REDUCED_MOTION_FLAG = os.path.expanduser("~/.config/negi-os/reduced-motion")

# 5x7 dot-matrix font glyphs for clock digits and colon
DOT_GLYPHS = {
    "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
    "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
    "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
    "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
    "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
    "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
    "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
    "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
    "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
    "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
    ":": ["00", "00", "11", "00", "11", "00", "00"],
    " ": ["00", "00", "00", "00", "00", "00", "00"],
}

CSS = b"""
* {
    font-family: "JetBrains Mono", "DejaVu Sans Mono", monospace;
    box-shadow: none;
}

window {
    background-color: #000000;
    color: #FFFFFF;
}

.negi-root {
    background-color: transparent;
    color: #FFFFFF;
}

.status-bar {
    background-color: rgba(12, 12, 12, 0.94);
    border-bottom: 1px solid #222222;
    padding: 6px 18px;
}

.brand-tag {
    color: #FFFFFF;
    font-size: 13px;
    letter-spacing: 3px;
    font-weight: 700;
}

.brand-dot {
    color: #E53935;
    font-size: 11px;
}

.brand-ver {
    color: #777777;
    font-size: 10px;
    letter-spacing: 1px;
}

.status-btn {
    background-color: transparent;
    color: #D0D0D0;
    border: 1px solid transparent;
    border-radius: 6px;
    padding: 3px 9px;
    font-size: 11px;
    letter-spacing: 1px;
}

.status-btn:hover {
    background-color: #1A1A1A;
    color: #FFFFFF;
    border-color: #3A3A3A;
}

.card {
    background-color: rgba(16, 16, 16, 0.92);
    border: 1px solid #2B2B2B;
    border-radius: 14px;
    padding: 12px 14px;
}

.card-date {
    color: #D0D0D0;
    font-size: 10px;
    letter-spacing: 2px;
}

.card-sub {
    color: #777777;
    font-size: 10px;
    letter-spacing: 1px;
}

.card-title {
    color: #FFFFFF;
    font-size: 18px;
    font-weight: 700;
    letter-spacing: 1px;
}

.card-cond {
    color: #D0D0D0;
    font-size: 10px;
    letter-spacing: 1.5px;
}

.mini-btn {
    background-color: #171717;
    color: #D0D0D0;
    border: 1px solid #2E2E2E;
    border-radius: 6px;
    padding: 3px 8px;
    font-size: 10px;
    letter-spacing: 1px;
}

.mini-btn:hover {
    background-color: #FFFFFF;
    color: #000000;
    border-color: #FFFFFF;
}

.dock-pill {
    background-color: rgba(18, 18, 18, 0.94);
    border: 1px solid #303030;
    border-radius: 16px;
    padding: 7px 12px;
}

.dock-btn {
    background-color: transparent;
    border: 1px solid transparent;
    border-radius: 10px;
    padding: 4px;
}

.dock-btn:hover {
    background-color: #222222;
    border-color: #4A4A4A;
}

.dock-btn:active {
    background-color: #333333;
}

popover, menu {
    background-color: #141414;
    color: #FFFFFF;
    border: 1px solid #555555;
    border-radius: 10px;
    padding: 6px;
}

menuitem {
    padding: 8px 14px;
    color: #D0D0D0;
    font-size: 12px;
    border-radius: 6px;
}

menuitem:hover {
    background-color: #FFFFFF;
    color: #000000;
}

.modal-win {
    background-color: #0D0D0D;
    color: #FFFFFF;
    border: 1px solid #3A3A3A;
    border-radius: 12px;
}

.modal-btn {
    background-color: #171717;
    color: #FFFFFF;
    border: 1px solid #333333;
    border-radius: 8px;
    padding: 10px 14px;
    font-size: 12px;
}

.modal-btn:hover {
    background-color: #FFFFFF;
    color: #000000;
}
"""


def is_reduced_motion() -> bool:
    return os.path.exists(REDUCED_MOTION_FLAG)


def read_battery_status() -> str:
    bats = sorted(glob.glob("/sys/class/power_supply/BAT*"))
    if not bats:
        return ""
    bat = bats[0]
    try:
        with open(os.path.join(bat, "capacity"), "r", encoding="utf-8") as f:
            cap = f.read().strip()
        with open(os.path.join(bat, "status"), "r", encoding="utf-8") as f:
            st = f.read().strip()
        prefix = "+" if st == "Charging" else ""
        return f"BAT {prefix}{cap}%"
    except OSError:
        return ""


def read_network_status() -> tuple[str, bool]:
    try:
        out = subprocess.check_output(
            ["nmcli", "-t", "-f", "TYPE,STATE,CONNECTION", "device"],
            stderr=subprocess.DEVNULL,
            text=True,
            timeout=2,
        )
        for line in out.splitlines():
            parts = line.split(":", 2)
            if len(parts) == 3 and parts[1] == "connected":
                dev_type, _, conn = parts
                if dev_type == "wifi":
                    return (f"WI-FI: {conn}", True)
                if dev_type == "ethernet":
                    return ("ETHERNET", True)
        return ("OFFLINE", False)
    except Exception:
        return ("OFFLINE", False)


def read_cpu_freq_ghz() -> str:
    try:
        with open("/proc/cpuinfo", "r", encoding="utf-8") as f:
            freqs = []
            for line in f:
                if line.startswith("cpu MHz"):
                    freqs.append(float(line.split(":", 1)[1].strip()))
            if freqs:
                return f"{(sum(freqs) / len(freqs)) / 1000.0:.1f} GHz"
    except OSError:
        pass
    return "-- GHz"


def read_mem_stats() -> tuple[int, str]:
    try:
        info = {}
        with open("/proc/meminfo", "r", encoding="utf-8") as f:
            for line in f:
                k, v = line.split(":", 1)
                info[k] = int(v.strip().split()[0])
        total_kb = info.get("MemTotal", 0)
        avail_kb = info.get("MemAvailable", info.get("MemFree", 0))
        if total_kb > 0:
            used_kb = max(0, total_kb - avail_kb)
            pct = int(round(used_kb * 100.0 / total_kb))
            used_gb = used_kb / (1024.0 * 1024.0)
            total_gb = total_kb / (1024.0 * 1024.0)
            return pct, f"{used_gb:.1f} GB / {total_gb:.0f} GB"
    except Exception:
        pass
    return 0, "-- / --"


def read_disk_usage() -> str:
    try:
        st = shutil.disk_usage("/")
        used_gb = st.used / (1024.0 ** 3)
        total_gb = st.total / (1024.0 ** 3)
        pct = int(round(st.used * 100.0 / max(1, st.total)))
        return f"SYS {used_gb:.1f}/{total_gb:.1f} GB ({pct}%)"
    except OSError:
        return "SYS --"


def read_volume() -> tuple[int, bool]:
    """Reads PipeWire/PulseAudio or ALSA volume % and mute state."""
    try:
        out = subprocess.check_output(
            ["pactl", "get-sink-volume", "@DEFAULT_SINK@"],
            stderr=subprocess.DEVNULL,
            text=True,
            timeout=1,
        )
        pct = 50
        for tok in out.split():
            if tok.endswith("%") and tok[:-1].isdigit():
                pct = min(100, max(0, int(tok[:-1])))
                break
        mute_out = subprocess.check_output(
            ["pactl", "get-sink-mute", "@DEFAULT_SINK@"],
            stderr=subprocess.DEVNULL,
            text=True,
            timeout=1,
        )
        muted = "yes" in mute_out.lower()
        return pct, muted
    except Exception:
        return 50, False


def adjust_volume(delta: str | None = None, toggle_mute: bool = False) -> None:
    try:
        if toggle_mute:
            subprocess.run(
                ["pactl", "set-sink-mute", "@DEFAULT_SINK@", "toggle"],
                stderr=subprocess.DEVNULL,
                stdout=subprocess.DEVNULL,
                timeout=1,
            )
        elif delta:
            subprocess.run(
                ["pactl", "set-sink-volume", "@DEFAULT_SINK@", delta],
                stderr=subprocess.DEVNULL,
                stdout=subprocess.DEVNULL,
                timeout=1,
            )
    except Exception:
        pass


class DotMatrixCanvas(Gtk.DrawingArea):
    """Draws the monochrome dot-matrix wallpaper + corner star emblem cached offscreen."""

    def __init__(self) -> None:
        super().__init__()
        self._cache_surface = None
        self._cache_size = (0, 0)
        self.connect("draw", self.on_draw)

    def _build_surface(self, w: int, h: int) -> cairo.ImageSurface:
        surf = cairo.ImageSurface(cairo.FORMAT_RGB24, max(1, w), max(1, h))
        cr = cairo.Context(surf)

        cr.set_source_rgb(0.0, 0.0, 0.0)
        cr.paint()

        spacing = 24
        cr.set_source_rgb(0.125, 0.125, 0.125)
        for y in range(spacing // 2, h, spacing):
            for x in range(spacing // 2, w, spacing):
                cr.arc(x, y, 1.15, 0, 6.283185)
                cr.fill()

        # Subtle bottom-right 4-point star emblem
        sx, sy = w - 34, h - 34
        r_out, r_in = 11.0, 3.2
        cr.set_source_rgb(0.35, 0.35, 0.35)
        cr.move_to(sx, sy - r_out)
        cr.line_to(sx + r_in, sy - r_in)
        cr.line_to(sx + r_out, sy)
        cr.line_to(sx + r_in, sy + r_in)
        cr.line_to(sx, sy + r_out)
        cr.line_to(sx - r_in, sy + r_in)
        cr.line_to(sx - r_out, sy)
        cr.line_to(sx - r_in, sy - r_in)
        cr.close_path()
        cr.fill()
        return surf

    def on_draw(self, widget: Gtk.Widget, cr: cairo.Context) -> bool:
        alloc = widget.get_allocation()
        w, h = alloc.width, alloc.height
        if self._cache_surface is None or self._cache_size != (w, h):
            self._cache_surface = self._build_surface(w, h)
            self._cache_size = (w, h)
        cr.set_source_surface(self._cache_surface, 0, 0)
        cr.paint()
        return False


class DotMatrixClockArea(Gtk.DrawingArea):
    """Draws 5x7 circular dot-matrix clock digits in pure white."""

    def __init__(self) -> None:
        super().__init__()
        self._text = "00:00"
        self.set_size_request(210, 56)
        self.connect("draw", self.on_draw)

    def set_time_text(self, text: str) -> None:
        if text != self._text:
            self._text = text
            self.queue_draw()

    def on_draw(self, widget: Gtk.Widget, cr: cairo.Context) -> bool:
        alloc = widget.get_allocation()
        chars = list(self._text)
        step = 6.2
        radius = 2.25
        gap = 8.0

        total_cols = sum(len(DOT_GLYPHS.get(c, ["00"])[0]) for c in chars)
        total_w = total_cols * step + max(0, len(chars) - 1) * gap
        total_h = 7 * step

        ox = (alloc.width - total_w) / 2.0 + step * 0.5
        oy = (alloc.height - total_h) / 2.0 + step * 0.5

        cur_x = ox
        for ch in chars:
            glyph = DOT_GLYPHS.get(ch, DOT_GLYPHS[" "])
            cols = len(glyph[0])
            for r in range(7):
                row_str = glyph[r]
                for c in range(cols):
                    px = cur_x + c * step
                    py = oy + r * step
                    if row_str[c] == "1":
                        cr.set_source_rgb(1.0, 1.0, 1.0)
                        cr.arc(px, py, radius, 0, 6.283185)
                        cr.fill()
                    elif ch != ":" and ch != " ":
                        cr.set_source_rgb(0.14, 0.14, 0.14)
                        cr.arc(px, py, 1.3, 0, 6.283185)
                        cr.fill()
            cur_x += cols * step + gap
        return False


class DotWeatherIcon(Gtk.DrawingArea):
    """Draws a crisp dot-matrix sun+cloud icon."""

    def __init__(self) -> None:
        super().__init__()
        self.set_size_request(64, 52)
        self.connect("draw", self.on_draw)

    def on_draw(self, widget: Gtk.Widget, cr: cairo.Context) -> bool:
        # Sun rays/disc (top right)
        cr.set_source_rgb(0.9, 0.9, 0.9)
        sx, sy = 40.0, 18.0
        for ang in range(0, 360, 45):
            rad = math.radians(ang)
            cr.arc(sx + math.cos(rad) * 11, sy + math.sin(rad) * 11, 1.3, 0, 6.283185)
            cr.fill()
        cr.arc(sx, sy, 6.2, 0, 6.283185)
        cr.fill()

        # Dot-matrix cloud (foreground)
        cloud_rows = [
            "000111000",
            "001111100",
            "011111110",
            "111111111",
            "111111111",
            "011111110",
        ]
        cr.set_source_rgb(1.0, 1.0, 1.0)
        for r, row in enumerate(cloud_rows):
            for c, val in enumerate(row):
                if val == "1":
                    cr.arc(10 + c * 4.4, 21 + r * 4.4, 1.75, 0, 6.283185)
                    cr.fill()
        return False


class RingGaugesArea(Gtk.DrawingArea):
    """Draws dual circular segmented CPU & Memory gauges."""

    def __init__(self) -> None:
        super().__init__()
        self.cpu_pct = 0
        self.mem_pct = 0
        self.cpu_sub = "-- GHz"
        self.mem_sub = "-- / --"
        self.set_size_request(224, 126)
        self.connect("draw", self.on_draw)

    def update_values(self, cpu_pct: int, mem_pct: int, cpu_sub: str, mem_sub: str) -> None:
        self.cpu_pct = max(0, min(100, cpu_pct))
        self.mem_pct = max(0, min(100, mem_pct))
        self.cpu_sub = cpu_sub
        self.mem_sub = mem_sub
        self.queue_draw()

    def _draw_gauge(self, cr: cairo.Context, cx: float, cy: float, label: str, pct: int, sub: str) -> None:
        segments = 32
        active = int(round((pct / 100.0) * segments))
        r_in = 29.0
        r_out = 37.5
        cr.set_line_width(2.3)

        for i in range(segments):
            ang = -math.pi / 2.0 + (2.0 * math.pi * i) / segments
            if i < active:
                cr.set_source_rgb(1.0, 1.0, 1.0)
            else:
                cr.set_source_rgb(0.20, 0.20, 0.20)
            cr.move_to(cx + math.cos(ang) * r_in, cy + math.sin(ang) * r_in)
            cr.line_to(cx + math.cos(ang) * r_out, cy + math.sin(ang) * r_out)
            cr.stroke()

        # Center percentage label
        cr.select_font_face("JetBrains Mono", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
        cr.set_font_size(10.5)
        txt = f"{label}: {pct}%"
        ext = cr.text_extents(txt)
        cr.set_source_rgb(1.0, 1.0, 1.0)
        cr.move_to(cx - ext.width / 2.0, cy + ext.height / 2.0)
        cr.show_text(txt)

        # Sub-label beneath ring
        cr.select_font_face("JetBrains Mono", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
        cr.set_font_size(9.0)
        ext2 = cr.text_extents(sub)
        cr.set_source_rgb(0.55, 0.55, 0.55)
        cr.move_to(cx - ext2.width / 2.0, cy + 52.0)
        cr.show_text(sub)

    def on_draw(self, widget: Gtk.Widget, cr: cairo.Context) -> bool:
        alloc = widget.get_allocation()
        w = alloc.width
        self._draw_gauge(cr, w * 0.26, 48.0, "CPU", self.cpu_pct, self.cpu_sub)
        self._draw_gauge(cr, w * 0.74, 48.0, "MEM", self.mem_pct, self.mem_sub)
        return False


class VolumeWaveArea(Gtk.DrawingArea):
    """Draws segmented audio level bars matching the monochrome waveform aesthetic."""

    def __init__(self) -> None:
        super().__init__()
        self.vol_pct = 50
        self.muted = False
        self.set_size_request(210, 34)
        self.connect("draw", self.on_draw)

    def update_vol(self, pct: int, muted: bool) -> None:
        self.vol_pct = max(0, min(100, pct))
        self.muted = muted
        self.queue_draw()

    def on_draw(self, widget: Gtk.Widget, cr: cairo.Context) -> bool:
        alloc = widget.get_allocation()
        w, h = alloc.width, alloc.height
        bars = 28
        step = w / float(bars)
        active_bars = 0 if self.muted else int(round((self.vol_pct / 100.0) * bars))
        heights = [0.35, 0.55, 0.85, 0.65, 0.95, 0.50, 0.75, 0.40, 0.90, 0.60]

        for i in range(bars):
            bh = (h - 10) * heights[i % len(heights)]
            x = i * step + 2
            y = (h - 6 - bh) / 2.0
            if i < active_bars:
                cr.set_source_rgb(0.95, 0.95, 0.95)
            else:
                cr.set_source_rgb(0.22, 0.22, 0.22)
            cr.rectangle(x, y, max(2.0, step - 4.0), bh)
            cr.fill()

        # Progress track + red indicator dot
        ty = h - 3.0
        cr.set_source_rgb(0.24, 0.24, 0.24)
        cr.rectangle(2, ty, w - 4, 1.5)
        cr.fill()

        fill_w = 0 if self.muted else (w - 8) * (self.vol_pct / 100.0)
        cr.set_source_rgb(0.90, 0.90, 0.90)
        cr.rectangle(2, ty, fill_w, 1.5)
        cr.fill()

        cr.set_source_rgb(0.90, 0.22, 0.21)
        cr.arc(2 + fill_w, ty + 0.75, 3.2, 0, 6.283185)
        cr.fill()
        return False


class DockIconArea(Gtk.DrawingArea):
    """Draws crisp monochrome vector line icons for the bottom dock."""

    def __init__(self, kind: str) -> None:
        super().__init__()
        self.kind = kind
        self.set_size_request(34, 34)
        self.connect("draw", self.on_draw)

    def on_draw(self, widget: Gtk.Widget, cr: cairo.Context) -> bool:
        alloc = widget.get_allocation()
        cx, cy = alloc.width / 2.0, alloc.height / 2.0
        cr.set_source_rgb(0.88, 0.88, 0.88)
        cr.set_line_width(1.6)
        cr.set_line_cap(cairo.LINE_CAP_ROUND)
        cr.set_line_join(cairo.LINE_JOIN_ROUND)

        if self.kind == "browser":
            r = 10.5
            cr.arc(cx, cy, r, 0, 6.283185)
            cr.stroke()
            cr.save()
            cr.translate(cx, cy)
            cr.scale(0.48, 1.0)
            cr.arc(0, 0, r, 0, 6.283185)
            cr.restore()
            cr.stroke()
            cr.move_to(cx - r, cy)
            cr.line_to(cx + r, cy)
            cr.stroke()
            cr.move_to(cx, cy - r)
            cr.line_to(cx, cy + r)
            cr.stroke()

        elif self.kind == "files":
            cr.move_to(cx - 11, cy - 7)
            cr.line_to(cx - 3, cy - 7)
            cr.line_to(cx, cy - 4)
            cr.line_to(cx + 11, cy - 4)
            cr.line_to(cx + 11, cy + 8)
            cr.line_to(cx - 11, cy + 8)
            cr.close_path()
            cr.stroke()

        elif self.kind == "terminal":
            cr.rectangle(cx - 11, cy - 8, 22, 16)
            cr.stroke()
            cr.move_to(cx - 7, cy - 3)
            cr.line_to(cx - 3, cy)
            cr.line_to(cx - 7, cy + 3)
            cr.stroke()
            cr.move_to(cx, cy + 3)
            cr.line_to(cx + 6, cy + 3)
            cr.stroke()

        elif self.kind == "notes":
            cr.rectangle(cx - 8, cy - 10, 16, 20)
            cr.stroke()
            for dy in (-4, 0, 4):
                cr.move_to(cx - 4, cy + dy)
                cr.line_to(cx + 4, cy + dy)
                cr.stroke()

        elif self.kind == "whatsapp":
            cr.arc(cx, cy - 1, 9.5, 0.6, 6.283185 + 0.15)
            cr.line_to(cx - 10, cy + 9.5)
            cr.close_path()
            cr.stroke()
            for dx in (-3.5, 0.0, 3.5):
                cr.arc(cx + dx, cy - 1, 1.1, 0, 6.283185)
                cr.fill()

        elif self.kind == "apps":
            for gx in (-5.5, 0.0, 5.5):
                for gy in (-5.5, 0.0, 5.5):
                    cr.arc(cx + gx, cy + gy, 1.7, 0, 6.283185)
                    cr.fill()

        elif self.kind == "settings":
            cr.arc(cx, cy, 4.0, 0, 6.283185)
            cr.stroke()
            cr.arc(cx, cy, 8.2, 0, 6.283185)
            cr.stroke()
            for i in range(8):
                a = i * math.pi / 4.0
                cr.move_to(cx + math.cos(a) * 8.2, cy + math.sin(a) * 8.2)
                cr.line_to(cx + math.cos(a) * 11.0, cy + math.sin(a) * 11.0)
                cr.stroke()
        return False


class NegiShellWindow(Gtk.Window):
    def __init__(self) -> None:
        super().__init__(title="NEGI OS")
        self.set_type_hint(Gdk.WindowTypeHint.DESKTOP)
        self.set_decorated(False)
        self.set_skip_taskbar_hint(True)
        self.set_skip_pager_hint(True)
        self.apply_monitor_geometry()

        screen = Gdk.Screen.get_default()
        if screen is not None:
            screen.connect("size-changed", lambda *_: self.apply_monitor_geometry())
            screen.connect("monitors-changed", lambda *_: self.apply_monitor_geometry())

        provider = Gtk.CssProvider()
        provider.load_from_data(CSS)
        Gtk.StyleContext.add_provider_for_screen(
            Gdk.Screen.get_default(),
            provider,
            Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION,
        )

        overlay = Gtk.Overlay()
        self.add(overlay)

        self.canvas = DotMatrixCanvas()
        overlay.add(self.canvas)

        root_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=0)
        root_box.get_style_context().add_class("negi-root")
        overlay.add_overlay(root_box)

        # ── Top System Status Bar ────────────────────────────────────────────
        status_bar = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=8)
        status_bar.get_style_context().add_class("status-bar")
        root_box.pack_start(status_bar, False, False, 0)

        brand_lbl = Gtk.Label(label="NEGI OS")
        brand_lbl.get_style_context().add_class("brand-tag")
        status_bar.pack_start(brand_lbl, False, False, 0)

        dot_lbl = Gtk.Label(label="●")
        dot_lbl.get_style_context().add_class("brand-dot")
        status_bar.pack_start(dot_lbl, False, False, 2)

        ver_lbl = Gtk.Label(label="v0.1")
        ver_lbl.get_style_context().add_class("brand-ver")
        status_bar.pack_start(ver_lbl, False, False, 4)

        status_bar.pack_start(Gtk.Box(), True, True, 0)

        self.mini_clock = Gtk.Label(label="00:00")
        self.mini_clock.get_style_context().add_class("status-btn")
        status_bar.pack_start(self.mini_clock, False, False, 0)

        self.mini_date = Gtk.Label(label="")
        self.mini_date.get_style_context().add_class("status-btn")
        status_bar.pack_start(self.mini_date, False, False, 0)

        self.net_btn = Gtk.Button(label="OFFLINE")
        self.net_btn.get_style_context().add_class("status-btn")
        self.net_btn.connect("clicked", lambda *_: self.spawn_detached(["negi-wifi"]))
        status_bar.pack_start(self.net_btn, False, False, 0)

        self.bat_lbl = Gtk.Label(label="")
        self.bat_lbl.get_style_context().add_class("status-btn")
        status_bar.pack_start(self.bat_lbl, False, False, 0)

        self.vol_btn = Gtk.Button(label="VOL 50%")
        self.vol_btn.get_style_context().add_class("status-btn")
        self.vol_btn.connect("clicked", self.on_toggle_mute)
        status_bar.pack_start(self.vol_btn, False, False, 0)

        apps_btn = Gtk.Button(label="APPS")
        apps_btn.get_style_context().add_class("status-btn")
        apps_btn.connect("clicked", self.on_apps_drawer)
        status_bar.pack_start(apps_btn, False, False, 0)

        sys_btn = Gtk.Button(label="SYSTEM")
        sys_btn.get_style_context().add_class("status-btn")
        sys_btn.connect("clicked", self.on_system_menu)
        status_bar.pack_start(sys_btn, False, False, 0)

        power_btn = Gtk.Button(label="POWER")
        power_btn.get_style_context().add_class("status-btn")
        power_btn.connect("clicked", lambda *_: self.spawn_detached(["negi-power"]))
        status_bar.pack_start(power_btn, False, False, 0)

        # ── Main Body: Left Telemetry Widget Stack ───────────────────────────
        body_row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=0)
        body_row.set_margin_top(14)
        body_row.set_margin_start(18)
        body_row.set_margin_end(18)
        root_box.pack_start(body_row, True, True, 0)

        left_col = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=10)
        left_col.set_size_request(254, -1)
        left_col.set_valign(Gtk.Align.START)
        body_row.pack_start(left_col, False, False, 0)

        # Card 1: Dot-Matrix Clock & Date
        clock_card = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=4)
        clock_card.get_style_context().add_class("card")
        left_col.pack_start(clock_card, False, False, 0)

        self.dot_clock = DotMatrixClockArea()
        clock_card.pack_start(self.dot_clock, False, False, 0)

        self.date_lbl = Gtk.Label(label="")
        self.date_lbl.get_style_context().add_class("card-date")
        clock_card.pack_start(self.date_lbl, False, False, 0)

        self.loc_lbl = Gtk.Label(label="● NEGI OS · READY")
        self.loc_lbl.get_style_context().add_class("card-sub")
        clock_card.pack_start(self.loc_lbl, False, False, 0)

        # Card 2: Live Weather (synced when online)
        weather_card = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        weather_card.get_style_context().add_class("card")
        left_col.pack_start(weather_card, False, False, 0)

        weather_card.pack_start(DotWeatherIcon(), False, False, 0)

        w_info = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=2)
        w_info.set_valign(Gtk.Align.CENTER)
        weather_card.pack_start(w_info, True, True, 0)

        self.temp_lbl = Gtk.Label(label="--°C")
        self.temp_lbl.get_style_context().add_class("card-title")
        self.temp_lbl.set_xalign(0.0)
        w_info.pack_start(self.temp_lbl, False, False, 0)

        self.cond_lbl = Gtk.Label(label="OFFLINE")
        self.cond_lbl.get_style_context().add_class("card-cond")
        self.cond_lbl.set_xalign(0.0)
        w_info.pack_start(self.cond_lbl, False, False, 0)

        self.hum_lbl = Gtk.Label(label="CONNECT WI-FI TO SYNC")
        self.hum_lbl.get_style_context().add_class("card-sub")
        self.hum_lbl.set_xalign(0.0)
        w_info.pack_start(self.hum_lbl, False, False, 0)

        # Card 3: Live CPU & RAM Segmented Ring Gauges
        gauge_card = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=2)
        gauge_card.get_style_context().add_class("card")
        left_col.pack_start(gauge_card, False, False, 0)

        self.gauges = RingGaugesArea()
        gauge_card.pack_start(self.gauges, False, False, 0)

        # Card 4: Audio Control & System Storage
        audio_card = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=6)
        audio_card.get_style_context().add_class("card")
        left_col.pack_start(audio_card, False, False, 0)

        audio_hdr = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=6)
        audio_card.pack_start(audio_hdr, False, False, 0)

        self.audio_title = Gtk.Label(label="AUDIO · 50%")
        self.audio_title.get_style_context().add_class("card-cond")
        self.audio_title.set_xalign(0.0)
        audio_hdr.pack_start(self.audio_title, True, True, 0)

        self.disk_lbl = Gtk.Label(label=read_disk_usage())
        self.disk_lbl.get_style_context().add_class("card-sub")
        audio_hdr.pack_start(self.disk_lbl, False, False, 0)

        self.vol_wave = VolumeWaveArea()
        audio_card.pack_start(self.vol_wave, False, False, 0)

        vol_btns = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=8)
        vol_btns.set_halign(Gtk.Align.CENTER)
        audio_card.pack_start(vol_btns, False, False, 0)

        for label, cb in [
            ("VOL -", lambda *_: self.change_vol("-5%")),
            ("MUTE", self.on_toggle_mute),
            ("VOL +", lambda *_: self.change_vol("+5%")),
        ]:
            b = Gtk.Button(label=label)
            b.get_style_context().add_class("mini-btn")
            b.connect("clicked", cb)
            vol_btns.pack_start(b, False, False, 0)

        # ── Bottom Centered Floating Dock ────────────────────────────────────
        dock_wrap = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=0)
        dock_wrap.set_halign(Gtk.Align.CENTER)
        dock_wrap.set_valign(Gtk.Align.END)
        dock_wrap.set_margin_bottom(14)
        root_box.pack_start(dock_wrap, False, False, 0)

        dock = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=8)
        dock.get_style_context().add_class("dock-pill")
        dock_wrap.pack_start(dock, False, False, 0)

        dock_items = [
            ("browser", "Chromium Web Browser (Super+B)", lambda *_: self.spawn_detached(["negi-browser"])),
            ("files", "Files & Drives (Super+F)", lambda *_: self.spawn_detached(["pcmanfm"])),
            ("terminal", "Terminal (Super+T)", lambda *_: self.spawn_detached(["lxterminal"])),
            ("notes", "Notes Editor (Super+E)", lambda *_: self.spawn_detached(["mousepad"])),
            ("whatsapp", "WhatsApp Web (Super+W)", lambda *_: self.spawn_detached(["negi-whatsapp"])),
            ("apps", "All Apps & Software Guide", self.on_apps_drawer),
            ("settings", "System Settings & Power (Super+P)", self.on_system_menu),
        ]
        for icon_kind, tip, handler in dock_items:
            btn = Gtk.Button()
            btn.get_style_context().add_class("dock-btn")
            btn.set_tooltip_text(tip)
            btn.add(DockIconArea(icon_kind))
            btn.connect("clicked", handler)
            dock.pack_start(btn, False, False, 0)

        # State & Timers
        self._tick_colon = True
        self._prev_cpu = None
        self._weather_last_fetch = 0.0
        self._weather_fetching = False

        self.update_fast_metrics()
        self.update_system_status()
        GLib.timeout_add_seconds(1, self.update_fast_metrics)
        GLib.timeout_add_seconds(4, self.update_system_status)

    def apply_monitor_geometry(self) -> None:
        display = Gdk.Display.get_default()
        if display is not None:
            mon = display.get_primary_monitor() or display.get_monitor(0)
            if mon is not None:
                geom = mon.get_geometry()
                self.move(geom.x, geom.y)
                self.resize(geom.width, geom.height)
                return
        screen = Gdk.Screen.get_default()
        if screen is not None:
            self.move(0, 0)
            self.resize(screen.get_width(), screen.get_height())

    def spawn_detached(self, cmd: list[str]) -> None:
        try:
            subprocess.Popen(
                cmd,
                start_new_session=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        except OSError:
            pass

    def _read_cpu_pct(self) -> int:
        try:
            with open("/proc/stat", "r", encoding="utf-8") as f:
                parts = f.readline().split()[1:]
            vals = [int(x) for x in parts]
            idle = vals[3] + (vals[4] if len(vals) > 4 else 0)
            total = sum(vals)
            if self._prev_cpu is None:
                self._prev_cpu = (idle, total)
                return 0
            p_idle, p_total = self._prev_cpu
            self._prev_cpu = (idle, total)
            dt = total - p_total
            di = idle - p_idle
            if dt <= 0:
                return 0
            return max(0, min(100, int(round((dt - di) * 100.0 / dt))))
        except Exception:
            return 0

    def update_fast_metrics(self) -> bool:
        now = time.localtime()
        if is_reduced_motion():
            sep = ":"
        else:
            self._tick_colon = not self._tick_colon
            sep = ":" if self._tick_colon else " "

        self.dot_clock.set_time_text(time.strftime(f"%H{sep}%M", now))
        self.date_lbl.set_text(time.strftime("%A, %d %b %Y", now).upper())
        self.mini_clock.set_text(time.strftime("%H:%M", now))
        self.mini_date.set_text(time.strftime("%a %d %b", now).upper())

        cpu_pct = self._read_cpu_pct()
        mem_pct, mem_str = read_mem_stats()
        self.gauges.update_values(cpu_pct, mem_pct, read_cpu_freq_ghz(), mem_str)
        return True

    def update_system_status(self) -> bool:
        net_lbl, online = read_network_status()
        self.net_btn.set_label(net_lbl)

        bat = read_battery_status()
        if bat:
            self.bat_lbl.set_text(bat)
            self.bat_lbl.show()
        else:
            self.bat_lbl.hide()

        vol_pct, muted = read_volume()
        self.vol_btn.set_label("MUTE" if muted else f"VOL {vol_pct}%")
        self.audio_title.set_text("AUDIO · MUTED" if muted else f"AUDIO · {vol_pct}%")
        self.vol_wave.update_vol(vol_pct, muted)
        self.disk_lbl.set_text(read_disk_usage())

        if online and not self._weather_fetching and (time.time() - self._weather_last_fetch > 900):
            self._weather_fetching = True
            threading.Thread(target=self._fetch_weather_bg, daemon=True).start()
        return True

    def _fetch_weather_bg(self) -> None:
        try:
            req = urllib.request.Request(
                "https://wttr.in/?format=j1",
                headers={"User-Agent": "NEGI-OS/0.1"},
            )
            with urllib.request.urlopen(req, timeout=5) as resp:
                data = json.loads(resp.read().decode("utf-8"))
            cur = data["current_condition"][0]
            area = data["nearest_area"][0]["areaName"][0]["value"].upper()
            temp_c = cur["temp_C"]
            desc = cur["weatherDesc"][0]["value"].upper()
            hum = cur["humidity"]
            today = data["weather"][0]
            hi, lo = today["maxtempC"], today["mintempC"]

            def apply_ui() -> bool:
                self.temp_lbl.set_text(f"{temp_c}°C")
                self.cond_lbl.set_text(desc[:22])
                self.hum_lbl.set_text(f"H:{hi}° L:{lo}° HUM {hum}%")
                self.loc_lbl.set_text(f"● {area} · {temp_c}°C")
                return False

            GLib.idle_add(apply_ui)
            self._weather_last_fetch = time.time()
        except Exception:
            pass
        finally:
            self._weather_fetching = False

    def change_vol(self, delta: str) -> None:
        adjust_volume(delta=delta)
        self.update_system_status()

    def on_toggle_mute(self, *_: object) -> None:
        adjust_volume(toggle_mute=True)
        self.update_system_status()

    def on_apps_drawer(self, *_: object) -> None:
        dlg = Gtk.Dialog(title="NEGI OS — APPS & SOFTWARE", transient_for=self, flags=0)
        dlg.get_style_context().add_class("modal-win")
        dlg.set_default_size(480, 420)
        dlg.add_button("CLOSE", Gtk.ResponseType.CLOSE)

        area = dlg.get_content_area()
        area.set_spacing(10)
        area.set_margin_top(16)
        area.set_margin_bottom(12)
        area.set_margin_start(18)
        area.set_margin_end(18)

        hdr = Gtk.Label(label="APPLICATIONS")
        hdr.get_style_context().add_class("card-title")
        hdr.set_xalign(0.0)
        area.pack_start(hdr, False, False, 0)

        grid = Gtk.Grid(column_spacing=8, row_spacing=8)
        grid.set_column_homogeneous(True)
        area.pack_start(grid, False, False, 4)

        apps = [
            ("Web Browser (Chromium)", ["negi-browser"]),
            ("WhatsApp Web", ["negi-whatsapp"]),
            ("File Manager (pcmanfm)", ["pcmanfm"]),
            ("Terminal (lxterminal)", ["lxterminal"]),
            ("Notes (mousepad)", ["mousepad"]),
            ("Image Viewer (gpicview)", ["gpicview"]),
            ("Wi-Fi & Network", ["negi-wifi"]),
            ("Power Controls", ["negi-power"]),
        ]
        for idx, (label, cmd) in enumerate(apps):
            b = Gtk.Button(label=label)
            b.get_style_context().add_class("modal-btn")
            b.connect("clicked", lambda _w, c=cmd, d=dlg: (self.spawn_detached(c), d.response(Gtk.ResponseType.CLOSE)))
            grid.attach(b, idx % 2, idx // 2, 1, 1)

        note = Gtk.Label(
            label="Install custom apps via Terminal:\n"
                  "• Debian packages: sudo apt update && sudo apt install <app>\n"
                  "• Local .deb files: sudo apt install ./package.deb\n"
                  "• Portable AppImage: chmod +x App.AppImage && ./App.AppImage"
        )
        note.get_style_context().add_class("card-sub")
        note.set_xalign(0.0)
        note.set_line_wrap(True)
        note.set_margin_top(8)
        area.pack_start(note, False, False, 0)

        dlg.show_all()
        dlg.run()
        dlg.destroy()

    def on_system_menu(self, widget: Gtk.Widget) -> None:
        menu = Gtk.Menu()
        items = [
            ("Web Browser (Chromium)", lambda *_: self.spawn_detached(["negi-browser"])),
            ("WhatsApp Web", lambda *_: self.spawn_detached(["negi-whatsapp"])),
            ("Files & Drives (pcmanfm)", lambda *_: self.spawn_detached(["pcmanfm"])),
            ("Wi-Fi & Network", lambda *_: self.spawn_detached(["negi-wifi"])),
            ("Terminal", lambda *_: self.spawn_detached(["lxterminal"])),
            ("Audio Mixer", lambda *_: self.spawn_detached(["lxterminal", "-e", "alsamixer"])),
            ("Display Resolution", self.on_display_dialog),
            ("System Error Logs", lambda *_: self.spawn_detached(["lxterminal", "-e", "journalctl -p err -b --no-pager; read -p 'Press Enter...' _"])),
            (
                "Enable Blur & Fade Effects" if is_reduced_motion() else "Enable Reduced Motion (No Blur/Fade)",
                self.toggle_reduced_motion,
            ),
            ("Power (Sleep / Restart / Shutdown)", lambda *_: self.spawn_detached(["negi-power"])),
        ]
        for label, cb in items:
            mi = Gtk.MenuItem(label=label)
            mi.connect("activate", cb)
            menu.append(mi)
        menu.show_all()
        menu.popup_at_widget(widget, Gdk.Gravity.SOUTH_EAST, Gdk.Gravity.NORTH_EAST, None)

    def toggle_reduced_motion(self, *_: object) -> None:
        os.makedirs(os.path.dirname(REDUCED_MOTION_FLAG), exist_ok=True)
        if is_reduced_motion():
            os.remove(REDUCED_MOTION_FLAG)
        else:
            with open(REDUCED_MOTION_FLAG, "w", encoding="utf-8") as f:
                f.write("1\n")
        self.spawn_detached(["negi-compositor"])
        self.update_fast_metrics()

    def on_display_dialog(self, *_: object) -> None:
        dlg = Gtk.Dialog(title="Display Resolution", transient_for=self, flags=0)
        dlg.add_button("CLOSE", Gtk.ResponseType.CLOSE)
        box = dlg.get_content_area()
        box.set_spacing(8)
        box.set_margin_top(12)
        box.set_margin_bottom(12)
        box.set_margin_start(16)
        box.set_margin_end(16)
        for res in ["1920x1080", "1600x900", "1366x768", "1280x720", "1024x768"]:
            btn = Gtk.Button(label=res)
            btn.connect("clicked", lambda _b, r=res: self.spawn_detached(["xrandr", "-s", r]))
            box.pack_start(btn, False, False, 0)
        dlg.show_all()
        dlg.run()
        dlg.destroy()


def main() -> None:
    GLib.set_prgname("Negi-shell")
    win = NegiShellWindow()
    win.connect("destroy", Gtk.main_quit)
    win.show_all()
    if not read_battery_status():
        win.bat_lbl.hide()
    Gtk.main()


if __name__ == "__main__":
    main()
