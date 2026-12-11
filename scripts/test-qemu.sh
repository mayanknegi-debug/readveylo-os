#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
ISO_PATH="${1:-${ROOT_DIR}/build/readveylo-os-alpha-0.1.0-amd64.iso}"

if [[ ! -f "${ISO_PATH}" ]]; then
  echo "ERROR: ISO not found at ${ISO_PATH}"
  echo "Build it first with: sudo ./scripts/build-iso.sh"
  exit 1
fi

if ! command -v qemu-system-x86_64 >/dev/null 2>&1; then
  echo "ERROR: qemu-system-x86_64 is not installed."
  exit 1
fi

KVM_FLAGS=""
if [[ -r /dev/kvm && -w /dev/kvm ]]; then
  KVM_FLAGS="-enable-kvm -cpu host"
else
  echo "WARNING: /dev/kvm not accessible; falling back to TCG software emulation (slower)."
  KVM_FLAGS="-cpu qemu64"
fi

echo "Booting ${ISO_PATH} in QEMU (4 GB RAM, 2 vCPUs, user-mode networking)..."
exec qemu-system-x86_64 \
  ${KVM_FLAGS} \
  -m 4096 \
  -smp 2 \
  -cdrom "${ISO_PATH}" \
  -boot d \
  -vga std \
  -display gtk,gl=off \
  -netdev user,id=net0 \
  -device virtio-net-pci,netdev=net0 \
  -audiodev pa,id=snd0 \
  -device intel-hda -device hda-duplex,audiodev=snd0 \
  -serial stdio
