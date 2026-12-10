#!/usr/bin/env python3
"""
NEGI OS Desktop Shell (negi-shell)
Monochrome dot-matrix desktop environment for NEGI OS Experimental Build 0.1.
Developed by NEGI SOLTECH — Led and founded by Mayank Negi.
"""
import glob
import os
import subprocess
import time

import cairo
import gi

gi.require_version("Gtk", "3.0")
gi.require_version("Gdk", "3.0")
from gi.repository import Gdk, GLib, Gtk  # noqa: E402

REDUCED_MOTION_FLAG = os.path.expanduser("~/.config/negi-os/reduced-motion")

CSS = b"""
* {
    font-family: "JetBrains Mono", "DejaVu Sans Mono", monospace;
    border-radius: 0px;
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
    background-color: #000000;
    border-bottom: 1px solid #171717;
    padding: 10px 24px;
}

.brand-tag {
    color: #D0D0D0;
    font-size: 12px;
    letter-spacing: 3px;
    font-weight: 700;
}

.status-btn {
    background-color: #000000;
    color: #D0D0D0;
    border: 1px solid #262626;
    padding: 5px 12px;
    font-size: 11px;
    letter-spacing: 1px;
}

.status-btn:hover {
    background-color: #171717;
    color: #FFFFFF;
    border-color: #777777;
}

.clock-time {
    color: #FFFFFF;
    font-size: 96px;
    font-weight: 700;
    letter-spacing: 6px;
}

.clock-date {
    color: #D0D0D0;
    font-size: 15px;
    letter-spacing: 4px;
}

.brand-subtitle {
    color: #777777;
    font-size: 11px;
    letter-spacing: 3px;
}

.whatsapp-btn {
    background-color: #FFFFFF;
    color: #000000;
    border: 1px solid #FFFFFF;
    padding: 16px 40px;
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 3px;
}

.whatsapp-btn:hover {
    background-color: #D0D0D0;
    border-color: #D0D0D0;
}

.whatsapp-btn:active {
    background-color: #777777;
    color: #FFFFFF;
}

.hint-label {
    color: #777777;
    font-size: 10px;
    letter-spacing: 2px;
}

popover, menu {
    background-color: #171717;
    color: #FFFFFF;
    border: 1px solid #777777;
    padding: 6px;
}

menuitem {
    padding: 8px 14px;
    color: #D0D0D0;
    font-size: 12px;
}

menuitem:hover {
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


def read_network_status() -> str:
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
                    return f"WI-FI: {conn}"
                if dev_type == "ethernet":
                    return "ETHERNET"
        return "OFFLINE"
    except Exception:
        return "NET: N/A"


class DotMatrixCanvas(Gtk.DrawingArea):
    """Draws the monochrome dot-matrix wallpaper cached to an offscreen surface."""

    def __init__(self) -> None:
        super().__init__()
        self._cache_surface = None
        self._cache_size = (0, 0)
        self.connect("draw", self.on_draw)

    def _build_surface(self, w: int, h: int) -> cairo.ImageSurface:
        surf = cairo.ImageSurface(cairo.FORMAT_RGB24, max(1, w), max(1, h))
        cr = cairo.Context(surf)

        # Pure black background
        cr.set_source_rgb(0.0, 0.0, 0.0)
        cr.paint()

        # Subtle dot-matrix grid (#171717)
        spacing = 28
        cr.set_source_rgb(0.09, 0.09, 0.09)
        for y in range(spacing // 2, h, spacing):
            for x in range(spacing // 2, w, spacing):
                cr.arc(x, y, 1.1, 0, 6.283185)
                cr.fill()

        # Subtle corner geometric registration marks (#2E2E2E)
        cr.set_source_rgb(0.18, 0.18, 0.18)
        cr.set_line_width(1.0)
        pad = 28
        arm = 16
        for cx, cy, dx, dy in [
            (pad, pad + 48, 1, 1),
            (w - pad, pad + 48, -1, 1),
            (pad, h - pad, 1, -1),
            (w - pad, h - pad, -1, -1),
        ]:
            cr.move_to(cx, cy)
            cr.line_to(cx + arm * dx, cy)
            cr.move_to(cx, cy)
            cr.line_to(cx, cy + arm * dy)
            cr.stroke()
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


class NegiShellWindow(Gtk.Window):
    def __init__(self) -> None:
        super().__init__(title="NEGI OS")
        self.set_wmclass("Negi-shell", "Negi-shell")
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

        # Top System Status Bar
        status_bar = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=12)
        status_bar.get_style_context().add_class("status-bar")
        root_box.pack_start(status_bar, False, False, 0)

        brand_lbl = Gtk.Label(label="NEGI OS  ·  0.1")
        brand_lbl.get_style_context().add_class("brand-tag")
        status_bar.pack_start(brand_lbl, False, False, 0)

        spacer = Gtk.Box()
        status_bar.pack_start(spacer, True, True, 0)

        self.net_btn = Gtk.Button(label="CHECKING...")
        self.net_btn.get_style_context().add_class("status-btn")
        self.net_btn.connect("clicked", lambda *_: self.spawn_detached(["negi-wifi"]))
        status_bar.pack_start(self.net_btn, False, False, 0)

        self.bat_lbl = Gtk.Label(label="")
        self.bat_lbl.get_style_context().add_class("status-btn")
        status_bar.pack_start(self.bat_lbl, False, False, 0)

        self.mini_clock = Gtk.Label(label="")
        self.mini_clock.get_style_context().add_class("status-btn")
        status_bar.pack_start(self.mini_clock, False, False, 0)

        sys_btn = Gtk.Button(label="SYSTEM")
        sys_btn.get_style_context().add_class("status-btn")
        sys_btn.connect("clicked", self.on_system_menu)
        status_bar.pack_start(sys_btn, False, False, 0)

        power_btn = Gtk.Button(label="POWER")
        power_btn.get_style_context().add_class("status-btn")
        power_btn.connect("clicked", lambda *_: self.spawn_detached(["negi-power"]))
        status_bar.pack_start(power_btn, False, False, 0)

        # Center Main Area (Clock, Date, Branding, WhatsApp Launcher)
        center_box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=18)
        center_box.set_valign(Gtk.Align.CENTER)
        center_box.set_halign(Gtk.Align.CENTER)
        root_box.pack_start(center_box, True, True, 0)

        self.clock_lbl = Gtk.Label(label="00:00")
        self.clock_lbl.get_style_context().add_class("clock-time")
        center_box.pack_start(self.clock_lbl, False, False, 0)

        self.date_lbl = Gtk.Label(label="")
        self.date_lbl.get_style_context().add_class("clock-date")
        center_box.pack_start(self.date_lbl, False, False, 0)

        brand_sub = Gtk.Label(label="BY NEGI SOLTECH  ·  MAYANK NEGI")
        brand_sub.get_style_context().add_class("brand-subtitle")
        brand_sub.set_margin_bottom(24)
        center_box.pack_start(brand_sub, False, False, 0)

        wa_btn = Gtk.Button(label="OPEN WHATSAPP")
        wa_btn.get_style_context().add_class("whatsapp-btn")
        wa_btn.set_halign(Gtk.Align.CENTER)
        wa_btn.connect("clicked", lambda *_: self.spawn_detached(["negi-whatsapp"]))
        center_box.pack_start(wa_btn, False, False, 0)

        hint_lbl = Gtk.Label(label="SUPER+W WHATSAPP  ·  SUPER+N WI-FI  ·  SUPER+P POWER")
        hint_lbl.get_style_context().add_class("hint-label")
        hint_lbl.set_margin_top(16)
        center_box.pack_start(hint_lbl, False, False, 0)

        # Initial update + timers
        self._tick_colon = True
        self.update_clock()
        self.update_system_status()
        GLib.timeout_add_seconds(1, self.update_clock)
        GLib.timeout_add_seconds(5, self.update_system_status)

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

    def update_clock(self) -> bool:
        now = time.localtime()
        if is_reduced_motion():
            sep = ":"
        else:
            self._tick_colon = not self._tick_colon
            sep = ":" if self._tick_colon else " "
        self.clock_lbl.set_text(time.strftime(f"%H{sep}%M", now))
        self.date_lbl.set_text(time.strftime("%A, %d %B %Y", now).upper())
        self.mini_clock.set_text(time.strftime("%H:%M", now))
        return True

    def update_system_status(self) -> bool:
        self.net_btn.set_label(read_network_status())
        bat = read_battery_status()
        if bat:
            self.bat_lbl.set_text(bat)
            self.bat_lbl.show()
        else:
            self.bat_lbl.hide()
        return True

    def on_system_menu(self, widget: Gtk.Widget) -> None:
        menu = Gtk.Menu()
        items = [
            ("Files (pcmanfm)", lambda *_: self.spawn_detached(["pcmanfm"])),
            ("Wi-Fi & Network", lambda *_: self.spawn_detached(["negi-wifi"])),
            ("Terminal", lambda *_: self.spawn_detached(["lxterminal"])),
            ("Audio Mixer", lambda *_: self.spawn_detached(["lxterminal", "-e", "alsamixer"])),
            ("Display Resolution", self.on_display_dialog),
            ("System Error Logs", lambda *_: self.spawn_detached(["lxterminal", "-e", "journalctl -p err -b --no-pager; read -p 'Press Enter...' _"])),
            (
                "Disable Reduced Motion" if is_reduced_motion() else "Enable Reduced Motion",
                self.toggle_reduced_motion,
            ),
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
        self.update_clock()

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
    win = NegiShellWindow()
    win.connect("destroy", Gtk.main_quit)
    win.show_all()
    # Keep battery hidden if no battery present
    if not read_battery_status():
        win.bat_lbl.hide()
    Gtk.main()


if __name__ == "__main__":
    main()
