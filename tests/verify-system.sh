#!/usr/bin/env bash
set -euo pipefail

echo "========================================"
echo " NEGI OS 0.1 — Runtime Verification"
echo "========================================"

echo ""
echo "[1] Boot & Kernel"
uname -a
if command -v systemd-analyze >/dev/null 2>&1; then
  systemd-analyze || true
fi

echo ""
echo "[2] Plymouth Theme"
if command -v plymouth-set-default-theme >/dev/null 2>&1; then
  plymouth-set-default-theme
else
  echo "plymouth-set-default-theme not found"
fi

echo ""
echo "[3] Memory & CPU"
free -m
vmstat 1 2 | tail -n 1

echo ""
echo "[4] Running Systemd Services Count"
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
echo "[8] Desktop & Chromium Binaries"
for bin in openbox picom chromium negi-shell negi-whatsapp negi-wifi negi-power pcmanfm; do
  command -v "$bin" && echo "  OK: $bin" || echo "  MISSING: $bin"
done
