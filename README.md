# ReadVeylo OS

**Lightweight, Organized Productivity Operating System on Debian Stable**  
**Publisher:** NEGI SOLTECH (Founded by Mayank Negi)  
**Current Milestone:** Alpha `0.1.0` (`amd64` / `x86_64`)  
**Signature Software:** ReadVeylo Workspace (`v1.0.0`, `com.negisoltech.readveylo`)

ReadVeylo OS is an open-source Debian 12 (`bookworm`) desktop distribution built to make everyday multitasking, reading, writing, and research calm and dependable—especially on modest laptop hardware.

> [!NOTE]
> **Alpha Release Status**: ReadVeylo OS `0.1.0-alpha` is an active engineering preview. Test live images in a virtual machine or live USB first before installing on primary hardware. Performance and hardware compatibility claims apply only to configurations documented in [HARDWARE_COMPATIBILITY.md](HARDWARE_COMPATIBILITY.md) and [docs/benchmarks.md](docs/benchmarks.md).

---

## Product Ecosystem

- **ReadVeylo OS**: Debian Stable (`bookworm`) base with LightDM, Xorg, XFCE4 desktop, NetworkManager, PipeWire audio, and UFW default-deny firewall.
- **ReadVeylo Workspace** ([apps/readveylo-workspace](apps/readveylo-workspace)): Multi-panel productivity desktop application built with Electron, React, TypeScript, and `WebContentsView` for side-by-side web pages, local notes, custom layouts, and portable JSON backups.
- **NEGI SOLTECH Legacy Archive** ([legacy/negi-os-shell](legacy/negi-os-shell)): Historical NEGI OS 0.1 custom Openbox shell preserved for engineering reference.

---

## Curated Default Applications

| Category | Package / Tool | Purpose |
|---|---|---|
| Signature Workspace | **ReadVeylo Workspace** (`readveylo-workspace`) | Multi-pane web + notes productivity workspace |
| Web Browser | **Chromium** (`chromium`) | Full standards-compliant web browser |
| File Manager | **Thunar** (`thunar`, `gvfs`, `udisks2`) | Local, USB, NTFS/exFAT/FAT32 drive browsing |
| Terminal | **XFCE Terminal** (`xfce4-terminal`) | Clean ReadVeylo-themed shell |
| Text / Notes | **Mousepad** (`org.xfce.mousepad`) | Lightweight plain-text & code editor |
| Document / PDF | **Atril** (`atril`) | Fast PDF and document reader |
| Image Viewer | **Ristretto** (`ristretto`) | Lightweight image viewing |
| Archive Manager | **Xarchiver** (`xarchiver`, `zip`, `unzip`) | Compressed archives in Thunar & desktop |
| Package Manager | **Synaptic** (`synaptic`) + `apt` | Graphical & CLI Debian package management |
| System Utilities | **XFCE Task Manager**, **Screenshooter**, **Galculator** | Process monitoring, screenshots, calculator |

---

## Supported Architectures & Hardware Focus

- **Architecture:** `x86_64` (`amd64`), supporting both **UEFI** and **Legacy BIOS** boot.
- **Reference Hardware Target:** Lenovo ThinkPad L450 (Intel Core i5-5200U, Intel HD 5500 graphics, 8 GB RAM, SSD storage).
- **Virtualization Support:** Verified boot pipeline targeting QEMU (`x86_64`) prior to bare-metal hardware runs.

---

## Quick Start

1. **Test in a Virtual Machine or USB**: See [INSTALLATION.md](INSTALLATION.md) for non-destructive live boot via QEMU, USB flash drive, or Windows `D:\` + Grub2Win loopback.
2. **Build from Source**: See [BUILDING.md](BUILDING.md) to build `readveylo-workspace_1.0.0_amd64.deb` and `readveylo-os-alpha-0.1.0-amd64.iso` inside Debian Bookworm containers.
3. **Keep Your System Updated**:
   ```bash
   sudo apt update && sudo apt full-upgrade
   ```
   Automatic security updates (`unattended-upgrades`) and Debian `bookworm-security` are configured in the OS package list.

---

## Repository Documentation

- [BUILDING.md](BUILDING.md) — Reproducible `.deb` and `.iso` build guide
- [INSTALLATION.md](INSTALLATION.md) — Safe VM, USB, NTFS loopback, and persistence setup
- [HARDWARE_COMPATIBILITY.md](HARDWARE_COMPATIBILITY.md) — Reference hardware matrix & QEMU notes
- [CONTRIBUTING.md](CONTRIBUTING.md) — How to propose patches, test changes, and respect repo rules
- [SECURITY.md](SECURITY.md) — Security baseline, license boundaries, and vulnerability reporting
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) — Community standards
- [CHANGELOG.md](CHANGELOG.md) — Release and build history
- [ROADMAP.md](ROADMAP.md) — Alpha -> Beta -> 1.0 engineering milestones
- [docs/TECHNICAL_AUDIT.md](docs/TECHNICAL_AUDIT.md) — Stage A/B root-cause audit & migration record
- [docs/website-ia.md](docs/website-ia.md) — ReadVeylo OS website information architecture
