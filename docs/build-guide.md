# NEGI OS Build Guide

## Prerequisites

Debian Live Build (`live-build`) must run on an **x86_64 Linux environment** (Debian 12/13, Ubuntu, a Linux VM, or WSL2 with loop-device support) with at least **8 GB free disk space** and root (`sudo`) access.

Install required packages on Debian/Ubuntu:

```bash
sudo apt-get update
sudo apt-get install -y live-build debootstrap xorriso squashfs-tools qemu-system-x86
```

## Build Steps

1. Generate or verify PNG branding assets:
   ```bash
   python3 branding/generate_assets.py
   ```
2. Verify build host prerequisites:
   ```bash
   sudo ./scripts/check-env.sh
   ```
3. Build the bootable x86_64 hybrid ISO:
   ```bash
   sudo ./scripts/build-iso.sh
   ```
   Output: `build/negi-os-0.1-amd64.iso` and `build/negi-os-0.1-amd64.iso.sha256`.

4. Test the ISO in QEMU before writing to USB:
   ```bash
   ./scripts/test-qemu.sh
   ```
