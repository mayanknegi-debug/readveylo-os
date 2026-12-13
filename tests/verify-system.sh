#!/usr/bin/env bash
set -euo pipefail

echo "=============================================="
echo " ReadVeylo OS Alpha 0.1.0 - Runtime Verify"
echo "=============================================="

echo ""
echo "[1] OS Release & Kernel"
cat /etc/os-release || true
uname -a
if command -v systemd-analyze >/dev/null 2>&1; then
  systemd-analyze || true
fi

echo ""
echo "[2] Plymouth & Display Manager"
plymouth-set-default-theme || true
systemctl is-enabled lightdm.service || true
systemctl get-default || true
systemctl --failed --no-pager || true

echo ""
echo "[3] Memory & CPU"
free -m
vmstat 1 2 | tail -n 1

echo ""
echo "[4] Running Systemd Services"
systemctl list-units --type=service --state=running --no-pager --no-legend | wc -l

echo ""
echo "[5] NetworkManager & Connectivity"
nmcli general status || true
nmcli device status || true

echo ""
echo "[6] Firewall (UFW)"
sudo ufw status || true

echo ""
echo "[7] Power / Sleep Support (/sys/power/state)"
cat /sys/power/state || echo "Unavailable"

echo ""
echo "[8] Desktop & Signature App Binaries"
for bin in lightdm xfce4-session xfwm4 xfce4-panel xfdesktop thunar xfce4-terminal mousepad atril ristretto synaptic chromium nm-applet readveylo-about readveylo-password readveylo-desktop-init; do
  command -v "$bin" && echo "  OK: $bin" || echo "  MISSING: $bin"
done

if command -v readveylo-workspace >/dev/null 2>&1 || [ -x "/opt/ReadVeylo Workspace/readveylo-workspace" ]; then
  echo "  OK: readveylo-workspace"
else
  echo "  MISSING: readveylo-workspace"
fi
