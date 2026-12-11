#!/usr/bin/env bash
set -euo pipefail

echo "=== ReadVeylo OS Build Environment Check ==="

if [[ "$(uname -s)" != "Linux" ]]; then
  echo "ERROR: Debian Live Build requires a Linux host (native Linux, Linux VM, or container)."
  echo "Detected OS: $(uname -s)"
  exit 1
fi

if [[ "$(uname -m)" != "x86_64" ]]; then
  echo "ERROR: Target architecture is x86_64. Detected: $(uname -m)"
  exit 1
fi

MISSING=0
for cmd in lb debootstrap xorriso mksquashfs chroot; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "MISSING: $cmd"
    MISSING=1
  else
    echo "OK: $cmd ($(command -v "$cmd"))"
  fi
done

AVAIL_KB=$(df -Pk . | awk 'NR==2 {print $4}')
AVAIL_GB=$((AVAIL_KB / 1024 / 1024))
echo "Available disk space: ${AVAIL_GB} GB"
if (( AVAIL_GB < 8 )); then
  echo "WARNING: Less than 8 GB free disk space. Live build may run out of space."
fi

if [[ "$MISSING" -ne 0 ]]; then
  echo ""
  echo "Install missing tools on Debian/Ubuntu with:"
  echo "  sudo apt-get update && sudo apt-get install -y live-build debootstrap xorriso squashfs-tools"
  exit 1
fi

echo "Environment check passed."
