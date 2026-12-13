#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
WORK_DIR="${ROOT_DIR}/build/live-work"
PKG_STAGING="${ROOT_DIR}/build/packages"
OUT_ISO="${ROOT_DIR}/build/readveylo-os-alpha-0.1.0-amd64.iso"

if [[ "$(id -u)" -ne 0 ]]; then
  echo "ERROR: scripts/build-iso.sh must be run as root (use sudo)."
  exit 1
fi

"${SCRIPT_DIR}/check-env.sh"

echo "[1/5] Preparing live-build workspace at ${WORK_DIR}..."
mkdir -p "${WORK_DIR}"
cd "${WORK_DIR}"

mkdir -p \
  auto \
  config/package-lists \
  config/packages.chroot \
  config/archives \
  config/hooks/live \
  config/includes.chroot \
  config/bootloaders

cp -f "${ROOT_DIR}/config/live-build/auto/"* auto/
chmod +x auto/*
rm -f config/package-lists/*.chroot
cp -f "${ROOT_DIR}/config/live-build/package-lists/"* config/package-lists/
cp -f "${ROOT_DIR}/config/live-build/archives/"* config/archives/ 2>/dev/null || true
rm -f config/hooks/live/*.hook.*
cp -f "${ROOT_DIR}/config/live-build/hooks/"*.hook.* config/hooks/live/ 2>/dev/null || true
chmod +x config/hooks/live/*.hook.* 2>/dev/null || true

# Stage ReadVeylo Workspace .deb (and any local .deb packages) into packages.chroot
rm -f config/packages.chroot/*.deb
if ls "${PKG_STAGING}"/*.deb >/dev/null 2>&1; then
  echo "Staging local .deb packages into chroot:"
  ls -lh "${PKG_STAGING}"/*.deb
  cp -f "${PKG_STAGING}"/*.deb config/packages.chroot/
else
  echo "WARNING: No .deb packages found in ${PKG_STAGING}; building core OS without preinstalled ReadVeylo Workspace .deb."
fi

echo "[2/5] Staging ReadVeylo OS chroot overlay..."
CHROOT_DIR="${WORK_DIR}/config/includes.chroot"
rm -rf "${CHROOT_DIR}"
mkdir -p \
  "${CHROOT_DIR}/etc/readveylo-os" \
  "${CHROOT_DIR}/etc/lightdm/lightdm.conf.d" \
  "${CHROOT_DIR}/etc/xdg/autostart" \
  "${CHROOT_DIR}/etc/xdg/xfce4/panel" \
  "${CHROOT_DIR}/etc/xdg/xfce4/xfconf/xfce-perchannel-xml" \
  "${CHROOT_DIR}/etc/skel/.config/xfce4/panel" \
  "${CHROOT_DIR}/etc/skel/.config/xfce4/xfconf/xfce-perchannel-xml" \
  "${CHROOT_DIR}/etc/skel/.config/xfce4/terminal" \
  "${CHROOT_DIR}/etc/skel/.config/gtk-3.0" \
  "${CHROOT_DIR}/etc/systemd/system.conf.d" \
  "${CHROOT_DIR}/etc/polkit-1/rules.d" \
  "${CHROOT_DIR}/etc/initramfs-tools/conf.d" \
  "${CHROOT_DIR}/etc/initramfs-tools/hooks" \
  "${CHROOT_DIR}/usr/local/bin" \
  "${CHROOT_DIR}/usr/local/sbin" \
  "${CHROOT_DIR}/usr/share/readveylo-os/branding" \
  "${CHROOT_DIR}/usr/share/plymouth/themes/readveylo-os" \
  "${CHROOT_DIR}/usr/share/polkit-1/actions" \
  "${CHROOT_DIR}/usr/share/applications"

# Branding & Plymouth boot splash
cp -r "${ROOT_DIR}/branding/"* "${CHROOT_DIR}/usr/share/readveylo-os/branding/"
cp -r "${ROOT_DIR}/boot/plymouth/"* "${CHROOT_DIR}/usr/share/plymouth/themes/readveylo-os/"

# LightDM greeter & session setup
cp -f "${ROOT_DIR}/desktop/lightdm/20-readveylo-os.conf" "${CHROOT_DIR}/etc/lightdm/lightdm.conf.d/20-readveylo-os.conf"
cp -f "${ROOT_DIR}/desktop/lightdm/lightdm-gtk-greeter.conf" "${CHROOT_DIR}/etc/lightdm/lightdm-gtk-greeter.conf"

# XFCE defaults (both system XDG defaults and /etc/skel user skeleton)
cp -f "${ROOT_DIR}/desktop/xfce/xfconf/xfce-perchannel-xml/"*.xml "${CHROOT_DIR}/etc/xdg/xfce4/xfconf/xfce-perchannel-xml/"
cp -f "${ROOT_DIR}/desktop/xfce/xfconf/xfce-perchannel-xml/"*.xml "${CHROOT_DIR}/etc/skel/.config/xfce4/xfconf/xfce-perchannel-xml/"
cp -f "${ROOT_DIR}/desktop/xfce/panel/whiskermenu-1.rc" "${CHROOT_DIR}/etc/xdg/xfce4/panel/whiskermenu-1.rc"
cp -f "${ROOT_DIR}/desktop/xfce/panel/whiskermenu-1.rc" "${CHROOT_DIR}/etc/skel/.config/xfce4/panel/whiskermenu-1.rc"
cp -f "${ROOT_DIR}/desktop/terminal/terminalrc" "${CHROOT_DIR}/etc/skel/.config/xfce4/terminal/terminalrc"
cp -f "${ROOT_DIR}/desktop/gtk/gtk.css" "${CHROOT_DIR}/etc/skel/.config/gtk-3.0/gtk.css"

# Autostart initializer, About ReadVeylo OS & Password/Account Security utilities
cp -f "${ROOT_DIR}/desktop/autostart/readveylo-desktop-init.desktop" "${CHROOT_DIR}/etc/xdg/autostart/readveylo-desktop-init.desktop"
cp -f "${ROOT_DIR}/desktop/applications/readveylo-desktop-init" "${CHROOT_DIR}/usr/local/bin/readveylo-desktop-init"
cp -f "${ROOT_DIR}/desktop/applications/readveylo-about" "${CHROOT_DIR}/usr/local/bin/readveylo-about"
cp -f "${ROOT_DIR}/desktop/applications/readveylo-about.desktop" "${CHROOT_DIR}/usr/share/applications/readveylo-about.desktop"
cp -f "${ROOT_DIR}/desktop/applications/readveylo-password" "${CHROOT_DIR}/usr/local/bin/readveylo-password"
cp -f "${ROOT_DIR}/desktop/applications/readveylo-password.desktop" "${CHROOT_DIR}/usr/share/applications/readveylo-password.desktop"
cp -f "${ROOT_DIR}/desktop/applications/readveylo-account-helper" "${CHROOT_DIR}/usr/local/sbin/readveylo-account-helper"
cp -f "${ROOT_DIR}/desktop/applications/org.readveylo.account.policy" "${CHROOT_DIR}/usr/share/polkit-1/actions/org.readveylo.account.policy"
chmod +x "${CHROOT_DIR}/usr/local/bin/readveylo-desktop-init" "${CHROOT_DIR}/usr/local/bin/readveylo-about" "${CHROOT_DIR}/usr/local/bin/readveylo-password" "${CHROOT_DIR}/usr/local/sbin/readveylo-account-helper"

# System configs (release metadata, initramfs NTFS/fastboot, polkit power rules, systemd timeouts)
cp -f "${ROOT_DIR}/config/system/readveylo-os.conf" "${CHROOT_DIR}/etc/readveylo-os/release"
cp -f "${ROOT_DIR}/config/system/50-readveylo-power.rules" "${CHROOT_DIR}/etc/polkit-1/rules.d/50-readveylo-power.rules"
chmod 0644 "${CHROOT_DIR}/etc/polkit-1/rules.d/50-readveylo-power.rules"
cp -f "${ROOT_DIR}/config/system/systemd-timeouts.conf" "${CHROOT_DIR}/etc/systemd/system.conf.d/readveylo-timeouts.conf"
cp -f "${ROOT_DIR}/config/system/initramfs-modules" "${CHROOT_DIR}/etc/initramfs-tools/modules"
cp -f "${ROOT_DIR}/config/system/initramfs-fastboot.conf" "${CHROOT_DIR}/etc/initramfs-tools/conf.d/readveylo-fastboot.conf"
cp -f "${ROOT_DIR}/config/system/initramfs-hook-ntfs" "${CHROOT_DIR}/etc/initramfs-tools/hooks/readveylo-ntfs"
chmod +x "${CHROOT_DIR}/etc/initramfs-tools/hooks/readveylo-ntfs"

echo "[3/5] Running lb clean & lb config..."
lb clean --purge || true
lb config

echo "[4/5] Building ISO (this may take 15-25 minutes depending on mirror speed)..."
lb build

echo "[5/5] Finalizing ISO artifact..."
ISO_BUILT=$(ls -1 "${WORK_DIR}"/*.iso 2>/dev/null | head -n 1 || true)
if [[ -z "${ISO_BUILT}" ]]; then
  echo "ERROR: Expected ISO not found in ${WORK_DIR}."
  exit 1
fi

mv -f "${ISO_BUILT}" "${OUT_ISO}"
sha256sum "${OUT_ISO}" > "${OUT_ISO}.sha256"

ISO_SIZE=$(stat -c %s "${OUT_ISO}")
ISO_SHA=$(awk '{print $1}' "${OUT_ISO}.sha256")
BUILD_UTC=$(date -u +"%Y-%m-%dT%H:%M:%SZ")
WS_DEB_NAME=$(ls -1 "${PKG_STAGING}"/*.deb 2>/dev/null | head -n 1 | xargs -r basename || echo "none")

cat <<EOF > "${OUT_ISO}.metadata.json"
{
  "product": "ReadVeylo OS",
  "version": "0.1.0-alpha",
  "publisher": "NEGI SOLTECH",
  "architecture": "amd64",
  "debian_base": "bookworm",
  "iso_filename": "$(basename "${OUT_ISO}")",
  "size_bytes": ${ISO_SIZE},
  "sha256": "${ISO_SHA}",
  "built_at_utc": "${BUILD_UTC}",
  "readveylo_workspace_package": "${WS_DEB_NAME}"
}
EOF

echo "=== BUILD COMPLETE ==="
echo "ISO: ${OUT_ISO}"
echo "SHA256: ${ISO_SHA}"
cat "${OUT_ISO}.metadata.json"
