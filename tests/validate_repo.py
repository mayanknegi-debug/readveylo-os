#!/usr/bin/env python3
"""
Validate ReadVeylo OS repository structure, Python syntax, XML validity, PNG headers, and LF line endings.
"""
import os
import py_compile
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

PYTHON_FILES = [
    "branding/generate_assets.py",
    "desktop/applications/readveylo-about",
    "desktop/applications/readveylo-password",
    "desktop/applications/readveylo-account-helper",
]

XML_FILES = [
    "desktop/applications/org.readveylo.account.policy",
    "desktop/xfce/xfconf/xfce-perchannel-xml/xfce4-panel.xml",
    "desktop/xfce/xfconf/xfce-perchannel-xml/xfwm4.xml",
    "desktop/xfce/xfconf/xfce-perchannel-xml/xsettings.xml",
    "desktop/xfce/xfconf/xfce-perchannel-xml/xfce4-desktop.xml",
    "desktop/xfce/xfconf/xfce-perchannel-xml/xfce4-power-manager.xml",
    "desktop/xfce/xfconf/xfce-perchannel-xml/xfce4-notifyd.xml",
    "desktop/xfce/xfconf/xfce-perchannel-xml/xfce4-session.xml",
]

LF_FILES = [
    "config/live-build/auto/config",
    "config/live-build/auto/clean",
    "config/live-build/auto/build",
    "config/live-build/hooks/0100-readveylo-os-setup.hook.chroot",
    "config/live-build/hooks/0200-grub-menu.hook.binary",
    "config/live-build/package-lists/readveylo-os.list.chroot",
    "config/system/initramfs-fastboot.conf",
    "config/system/initramfs-hook-ntfs",
    "config/system/initramfs-modules",
    "config/system/systemd-timeouts.conf",
    "config/system/readveylo-os.conf",
    "config/system/50-readveylo-power.rules",
    "desktop/lightdm/20-readveylo-os.conf",
    "desktop/lightdm/lightdm-gtk-greeter.conf",
    "desktop/xfce/panel/whiskermenu-1.rc",
    "desktop/terminal/terminalrc",
    "desktop/gtk/gtk.css",
    "desktop/autostart/readveylo-desktop-init.desktop",
    "desktop/applications/readveylo-desktop-init",
    "desktop/applications/readveylo-about",
    "desktop/applications/readveylo-about.desktop",
    "desktop/applications/readveylo-password",
    "desktop/applications/readveylo-password.desktop",
    "desktop/applications/readveylo-account-helper",
    "desktop/applications/org.readveylo.account.policy",
    "boot/plymouth/readveylo-os.plymouth",
    "boot/plymouth/readveylo-os.script",
    "scripts/check-env.sh",
    "scripts/build-iso.sh",
    "scripts/build-workspace-deb.sh",
    "scripts/test-qemu.sh",
    "tests/verify-system.sh",
]

PNG_FILES = [
    "boot/plymouth/dot.png",
    "boot/plymouth/dot-dim.png",
    "boot/plymouth/logo.png",
    "branding/logo/readveylo-mark-32.png",
    "branding/logo/readveylo-mark-48.png",
    "branding/logo/readveylo-mark-64.png",
    "branding/logo/readveylo-mark-128.png",
    "branding/logo/readveylo-mark-256.png",
    "branding/wallpaper/readveylo-dark.png",
    "branding/wallpaper/readveylo-light.png",
]


def main() -> int:
    errors = 0

    for rel in PYTHON_FILES:
        p = os.path.join(ROOT, rel)
        try:
            py_compile.compile(p, doraise=True)
            print(f"OK (py_compile): {rel}")
        except py_compile.PyCompileError as exc:
            print(f"FAIL (py_compile): {rel}: {exc}")
            errors += 1

    for xml_rel in XML_FILES:
        try:
            ET.parse(os.path.join(ROOT, xml_rel))
            print(f"OK (xml): {xml_rel}")
        except ET.ParseError as exc:
            print(f"FAIL (xml): {xml_rel}: {exc}")
            errors += 1

    for rel in PNG_FILES:
        p = os.path.join(ROOT, rel)
        if not os.path.exists(p):
            print(f"FAIL (missing png): {rel}")
            errors += 1
            continue
        with open(p, "rb") as f:
            sig = f.read(8)
        if sig != b"\x89PNG\r\n\x1a\n":
            print(f"FAIL (invalid png): {rel}")
            errors += 1
        else:
            print(f"OK (png): {rel}")

    for rel in LF_FILES:
        p = os.path.join(ROOT, rel)
        if not os.path.exists(p):
            print(f"FAIL (missing file): {rel}")
            errors += 1
            continue
        with open(p, "rb") as f:
            data = f.read()
        if b"\r\n" in data:
            with open(p, "wb") as f:
                f.write(data.replace(b"\r\n", b"\n"))
            print(f"FIXED (CRLF->LF): {rel}")
        else:
            print(f"OK (LF): {rel}")

    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
