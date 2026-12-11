#!/usr/bin/env python3
"""
Validate NEGI OS repository structure, Python syntax, XML validity, PNG headers, and LF line endings.
"""
import os
import py_compile
import sys
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

PYTHON_FILES = [
    "branding/generate_assets.py",
    "desktop/system-panel/negi_shell.py",
    "applications/browser/negi-browser",
    "applications/whatsapp/negi-whatsapp",
    "network/negi-wifi",
    "power/negi-power",
]

LF_FILES = [
    "config/live-build/auto/config",
    "config/live-build/auto/clean",
    "config/live-build/auto/build",
    "config/live-build/hooks/0100-negi-os-setup.hook.chroot",
    "config/live-build/hooks/0200-grub-menu.hook.binary",
    "config/system/initramfs-fastboot.conf",
    "config/system/initramfs-hook-ntfs",
    "config/system/initramfs-modules",
    "config/system/systemd-timeouts.conf",
    "config/system/skel-bash_profile",
    "config/system/skel-xinitrc",
    "desktop/openbox/autostart",
    "desktop/openbox/menu.xml",
    "desktop/picom/negi-compositor",
    "desktop/system-panel/negi-shell",
    "desktop/system-panel/negi_shell.py",
    "applications/browser/negi-browser",
    "applications/whatsapp/negi-whatsapp",
    "network/negi-wifi",
    "power/negi-power",
    "scripts/check-env.sh",
    "scripts/build-iso.sh",
    "scripts/test-qemu.sh",
    "tests/verify-system.sh",
]

PNG_FILES = [
    "boot/plymouth/dot.png",
    "boot/plymouth/dot-dim.png",
    "branding/logo/negi-os-symbol.png",
    "branding/wallpaper/negi-dot-wallpaper.png",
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

    xml_path = os.path.join(ROOT, "desktop/openbox/rc.xml")
    for xml_rel in ["desktop/openbox/rc.xml", "desktop/openbox/menu.xml"]:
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
        with open(p, "rb") as f:
            data = f.read()
        if b"\r\n" in data:
            # Normalize to LF automatically
            with open(p, "wb") as f:
                f.write(data.replace(b"\r\n", b"\n"))
            print(f"FIXED (CRLF->LF): {rel}")
        else:
            print(f"OK (LF): {rel}")

    return 1 if errors else 0


if __name__ == "__main__":
    raise SystemExit(main())
