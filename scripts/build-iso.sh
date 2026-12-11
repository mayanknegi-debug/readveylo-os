#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
WORK_DIR="${ROOT_DIR}/build/live-work"
OUT_ISO="${ROOT_DIR}/build/negi-os-0.1-amd64.iso"

if [[ "$(id -u)" -ne 0 ]]; then
  echo "ERROR: scripts/build-iso.sh must be run as root (use sudo)."
  exit 1
fi

"${SCRIPT_DIR}/check-env.sh"

echo "[1/5] Preparing live-build workspace at ${WORK_DIR}..."
mkdir -p "${WORK_DIR}"
cd "${WORK_DIR}"

# Copy auto scripts and package lists
mkdir -p auto config/package-lists config/hooks/live config/archives config/includes.chroot config/bootloaders
cp -f "${ROOT_DIR}/config/live-build/auto/"* auto/
chmod +x auto/*
cp -f "${ROOT_DIR}/config/live-build/package-lists/"* config/package-lists/
cp -f "${ROOT_DIR}/config/live-build/archives/"* config/archives/ 2>/dev/null || true
cp -f "${ROOT_DIR}/config/live-build/hooks/"* config/hooks/live/ 2>/dev/null || true
chmod +x config/hooks/live/*.hook.chroot 2>/dev/null || true

echo "[2/5] Staging NEGI OS chroot overlay..."
CHROOT_DIR="${WORK_DIR}/config/includes.chroot"
rm -rf "${CHROOT_DIR}"
mkdir -p \
  "${CHROOT_DIR}/etc/negi-os" \
  "${CHROOT_DIR}/etc/xdg/openbox" \
  "${CHROOT_DIR}/etc/xdg/picom" \
  "${CHROOT_DIR}/etc/X11/xorg.conf.d" \
  "${CHROOT_DIR}/etc/systemd/system" \
  "${CHROOT_DIR}/etc/systemd/system.conf.d" \
  "${CHROOT_DIR}/etc/systemd/system/getty@tty1.service.d" \
  "${CHROOT_DIR}/etc/initramfs-tools/conf.d" \
  "${CHROOT_DIR}/etc/initramfs-tools/hooks" \
  "${CHROOT_DIR}/etc/skel/.config/openbox" \
  "${CHROOT_DIR}/usr/local/bin" \
  "${CHROOT_DIR}/usr/local/lib/negi-os" \
  "${CHROOT_DIR}/usr/share/negi-os/branding" \
  "${CHROOT_DIR}/usr/share/plymouth/themes/negi-os" \
  "${CHROOT_DIR}/usr/share/applications"

# Branding
cp -r "${ROOT_DIR}/branding/"* "${CHROOT_DIR}/usr/share/negi-os/branding/"

# Plymouth boot theme
cp -r "${ROOT_DIR}/boot/plymouth/"* "${CHROOT_DIR}/usr/share/plymouth/themes/negi-os/"

# GRUB branding/menu is applied safely by hooks/0200-grub-menu.hook.binary
cp -f "${ROOT_DIR}/config/live-build/hooks/"*.hook.binary config/hooks/live/ 2>/dev/null || true
chmod +x config/hooks/live/*.hook.* 2>/dev/null || true

# Desktop (Openbox, Picom, System Panel, Wallpaper)
cp -f "${ROOT_DIR}/desktop/openbox/rc.xml" "${CHROOT_DIR}/etc/xdg/openbox/rc.xml"
cp -f "${ROOT_DIR}/desktop/openbox/menu.xml" "${CHROOT_DIR}/etc/xdg/openbox/menu.xml"
cp -f "${ROOT_DIR}/desktop/openbox/autostart" "${CHROOT_DIR}/etc/xdg/openbox/autostart"
cp -f "${ROOT_DIR}/desktop/openbox/rc.xml" "${CHROOT_DIR}/etc/skel/.config/openbox/rc.xml"
cp -f "${ROOT_DIR}/desktop/openbox/menu.xml" "${CHROOT_DIR}/etc/skel/.config/openbox/menu.xml"
cp -f "${ROOT_DIR}/desktop/openbox/autostart" "${CHROOT_DIR}/etc/skel/.config/openbox/autostart"
chmod +x "${CHROOT_DIR}/etc/xdg/openbox/autostart" "${CHROOT_DIR}/etc/skel/.config/openbox/autostart"

cp -f "${ROOT_DIR}/desktop/picom/picom.conf" "${CHROOT_DIR}/etc/xdg/picom/picom.conf"
cp -f "${ROOT_DIR}/desktop/picom/picom-glx.conf" "${CHROOT_DIR}/etc/xdg/picom/picom-glx.conf"
cp -f "${ROOT_DIR}/desktop/picom/negi-compositor" "${CHROOT_DIR}/usr/local/bin/negi-compositor"
cp -f "${ROOT_DIR}/desktop/system-panel/negi_shell.py" "${CHROOT_DIR}/usr/local/lib/negi-os/negi_shell.py"
cp -f "${ROOT_DIR}/desktop/system-panel/negi-shell" "${CHROOT_DIR}/usr/local/bin/negi-shell"
chmod +x "${CHROOT_DIR}/usr/local/bin/negi-compositor" "${CHROOT_DIR}/usr/local/bin/negi-shell" "${CHROOT_DIR}/usr/local/lib/negi-os/negi_shell.py"

# Applications (Chromium Browser & WhatsApp Web launchers)
cp -f "${ROOT_DIR}/applications/browser/negi-browser" "${CHROOT_DIR}/usr/local/bin/negi-browser"
cp -f "${ROOT_DIR}/applications/browser/negi-browser.desktop" "${CHROOT_DIR}/usr/share/applications/negi-browser.desktop"
cp -f "${ROOT_DIR}/applications/whatsapp/negi-whatsapp" "${CHROOT_DIR}/usr/local/bin/negi-whatsapp"
cp -f "${ROOT_DIR}/applications/whatsapp/negi-whatsapp.desktop" "${CHROOT_DIR}/usr/share/applications/negi-whatsapp.desktop"
chmod +x "${CHROOT_DIR}/usr/local/bin/negi-browser" "${CHROOT_DIR}/usr/local/bin/negi-whatsapp"

# Network & Power helpers
cp -f "${ROOT_DIR}/network/negi-wifi" "${CHROOT_DIR}/usr/local/bin/negi-wifi"
cp -f "${ROOT_DIR}/power/negi-power" "${CHROOT_DIR}/usr/local/bin/negi-power"
chmod +x "${CHROOT_DIR}/usr/local/bin/negi-wifi" "${CHROOT_DIR}/usr/local/bin/negi-power"

# System configs (X11, autologin, bash_profile, polkit, firewall, sysctl)
cp -f "${ROOT_DIR}/config/system/negi-os.conf" "${CHROOT_DIR}/etc/negi-os/negi-os.conf"
cp -f "${ROOT_DIR}/config/system/tty1-autologin.conf" "${CHROOT_DIR}/etc/systemd/system/getty@tty1.service.d/override.conf"
cp -f "${ROOT_DIR}/config/system/systemd-timeouts.conf" "${CHROOT_DIR}/etc/systemd/system.conf.d/negi-timeouts.conf"
cp -f "${ROOT_DIR}/config/system/initramfs-modules" "${CHROOT_DIR}/etc/initramfs-tools/modules"
cp -f "${ROOT_DIR}/config/system/initramfs-fastboot.conf" "${CHROOT_DIR}/etc/initramfs-tools/conf.d/negi-fastboot.conf"
cp -f "${ROOT_DIR}/config/system/initramfs-hook-ntfs" "${CHROOT_DIR}/etc/initramfs-tools/hooks/negi-ntfs"
chmod +x "${CHROOT_DIR}/etc/initramfs-tools/hooks/negi-ntfs"
cp -f "${ROOT_DIR}/config/system/skel-bash_profile" "${CHROOT_DIR}/etc/skel/.bash_profile"
cp -f "${ROOT_DIR}/config/system/skel-xinitrc" "${CHROOT_DIR}/etc/skel/.xinitrc"
chmod +x "${CHROOT_DIR}/etc/skel/.xinitrc"

echo "[3/5] Running lb clean & lb config..."
lb clean --purge || true
lb config

echo "[4/5] Building ISO (this may take 10-25 minutes depending on mirror speed)..."
lb build

echo "[5/5] Finalizing ISO artifact..."
ISO_BUILT=$(ls -1 "${WORK_DIR}"/*.iso 2>/dev/null | head -n 1 || true)
if [[ -z "${ISO_BUILT}" ]]; then
  echo "ERROR: Expected ISO not found in ${WORK_DIR}."
  exit 1
fi

mv -f "${ISO_BUILT}" "${OUT_ISO}"
sha256sum "${OUT_ISO}" > "${OUT_ISO}.sha256"

echo "=== BUILD COMPLETE ==="
echo "ISO: ${OUT_ISO}"
echo "SHA256: $(cat "${OUT_ISO}.sha256")"
