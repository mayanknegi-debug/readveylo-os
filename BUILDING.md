# Building ReadVeylo OS from Source

ReadVeylo OS uses reproducible **Debian Live Build (`live-build`)** targeting **Debian 12 (`bookworm`, `amd64`)**, paired with a standalone Debian `.deb` build for **ReadVeylo Workspace**.

---

## Prerequisites

Building locally requires an `x86_64` Debian/Ubuntu Linux host (or Docker containers as used in GitHub Actions) with at least **12 GB** free disk space:

- Docker (recommended for clean host isolation), **or**
- Native Debian 12 Bookworm with:
  ```bash
  sudo apt-get update
  sudo apt-get install -y live-build debootstrap xorriso squashfs-tools initramfs-tools-core zstd python3 ca-certificates dosfstools mtools grub-pc-bin grub-efi-amd64-bin nodejs npm dpkg fakeroot xz-utils
  ```

---

## Step 1 — Generate Branding & Validate Repository

```bash
python3 branding/generate_assets.py
python3 tests/validate_repo.py
```

---

## Step 2 — Build ReadVeylo Workspace (`.deb`)

[scripts/build-workspace-deb.sh](scripts/build-workspace-deb.sh) automatically resolves the companion [readveylo-workspace](https://github.com/mayanknegi-debug/readveylo-workspace) repository (`WORKSPACE_SRC_DIR`, `build/workspace-src`, sibling `../readveylo-workspace`, or a shallow clone from GitHub) and packages it cleanly inside `node:22-bookworm` (ensuring `glibc 2.36` ABI parity with Debian 12 Bookworm):

```bash
docker run --rm -v "$(pwd):/workspace" -w /workspace node:22-bookworm bash -lc '
  apt-get update && apt-get install -y dpkg fakeroot xz-utils && ./scripts/build-workspace-deb.sh
'
```

Output:
- `build/packages/readveylo-workspace_1.0.0_amd64.deb`
- `build/packages/readveylo-workspace_1.0.0_amd64.deb.sha256`

---

## Step 3 — Build the Bootable Hybrid ISO

Run inside a privileged `debian:bookworm` container (or on native Debian 12 as `root`):

```bash
docker run --rm --privileged -v "$(pwd):/workspace" -w /workspace debian:bookworm bash -lc '
  apt-get update &&
  apt-get install -y live-build debootstrap xorriso squashfs-tools initramfs-tools-core zstd python3 ca-certificates dosfstools mtools grub-pc-bin grub-efi-amd64-bin &&
  ./scripts/build-iso.sh
'
```

Generated artifacts:
- `build/readveylo-os-alpha-0.1.0-amd64.iso`
- `build/readveylo-os-alpha-0.1.0-amd64.iso.sha256`
- `build/readveylo-os-alpha-0.1.0-amd64.iso.metadata.json`

---

## Automated GitHub Actions Pipeline

Every push to `main`/`master` and manual `workflow_dispatch` runs [.github/workflows/build-iso.yml](.github/workflows/build-iso.yml), which:
1. Builds `readveylo-workspace_1.0.0_amd64.deb` in `node:22-bookworm`.
2. Builds `readveylo-os-alpha-0.1.0-amd64.iso` in `debian:bookworm`.
3. Verifies initramfs NTFS support (`fuse.ko`, `ntfs-3g`, `mount.ntfs`), Plymouth theme, and `zstd` SquashFS.
4. Verifies `lightdm`, `xfce4-session`, `xfwm4`, `xfce4-panel`, `thunar`, `chromium`, `readveylo-workspace`, and shared library linkage (`ldd`), then executes headless `Xvfb` launch checks before uploading versioned artifacts.
