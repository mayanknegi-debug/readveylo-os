<div align="center">

![ReadVeylo OS Banner](docs/images/readveylo-os-banner.png)

# ReadVeylo OS

**Lightweight, Organized Productivity Operating System on Debian Stable**

[![Debian 12 Bookworm](https://img.shields.io/badge/Base-Debian%2012%20Bookworm%20(amd64)-A81D33)](https://www.debian.org/)
[![Official Site](https://img.shields.io/badge/Website-readveylo.site%2Fos-0f172a)](https://www.readveylo.site/os)
[![Desktop](https://img.shields.io/badge/Desktop-XFCE%204.18%20%2B%20LightDM-00A8E8)](docs/architecture.md)
[![Signature App](https://img.shields.io/badge/Signature%20App-ReadVeylo%20Workspace-2563EB)](https://github.com/mayanknegi-debug/readveylo-workspace)
[![License](https://img.shields.io/badge/License-Open%20Source%20(GPL--3.0%20%2F%20MIT)-111827)](LICENSE)

Developed and published by **[NEGI SOLTECH](https://www.readveylo.site/negi-soltech)** (led and founded by **[Mayank Negi](https://mayank.readveylo.site/)**).  
**Current Milestone:** Alpha `0.1.0` (`x86_64` / `amd64`) &bull; **[Official Page (readveylo.site/os)](https://www.readveylo.site/os)**

</div>

ReadVeylo OS is an open-source Debian 12 (`bookworm`) desktop distribution built to make everyday multitasking, reading, writing, and research calm and dependable—especially on modest laptop hardware.

> [!NOTE]
> **Alpha Release Status**: ReadVeylo OS `0.1.0-alpha` is an active engineering preview. Test live images in a virtual machine or live USB first before installing on primary hardware. Performance and hardware compatibility claims apply only to configurations documented in [HARDWARE_COMPATIBILITY.md](HARDWARE_COMPATIBILITY.md) and [docs/benchmarks.md](docs/benchmarks.md).

---

## Visual Overview

| Plymouth Boot Splash | ReadVeylo OS XFCE Desktop |
| :---: | :---: |
| ![ReadVeylo OS Plymouth Boot](docs/images/plymouth-boot.png) | ![ReadVeylo OS Desktop](docs/images/xfce-desktop.png) |

---

## Product Ecosystem

- **ReadVeylo OS** *(this repository &bull; [readveylo.site/os](https://www.readveylo.site/os))*: Debian Stable (`bookworm`) base with LightDM, Xorg, XFCE4 desktop, NetworkManager, PipeWire audio, NTFS live loopback support, password/login security utility (`readveylo-password`), and UFW default-deny firewall.
- **[ReadVeylo Workspace](https://github.com/mayanknegi-debug/readveylo-workspace)** *(independent open-source MIT repository &bull; [readveylo.site/app/workspace](https://www.readveylo.site/app/workspace))*: Signature multi-panel productivity desktop application built with Electron, React, TypeScript, and `WebContentsView` for side-by-side web pages, local notes, custom layouts, and portable JSON backups.
- **NEGI SOLTECH Legacy Archive** ([legacy/negi-os-shell](legacy/negi-os-shell)): Historical NEGI OS 0.1 custom Openbox shell preserved for engineering reference.

---

## Curated Default Applications

| Category | Package / Tool | Purpose |
|---|---|---|
| Signature Workspace | **[ReadVeylo Workspace](https://github.com/mayanknegi-debug/readveylo-workspace)** (`readveylo-workspace`) | Multi-pane web + notes productivity workspace (`.deb`) |
| Web Browser | **Chromium** (`chromium`) | Full standards-compliant web browser |
| File Manager | **Thunar** (`thunar`, `gvfs`, `udisks2`) | Local, USB, NTFS/exFAT/FAT32 drive browsing |
| Terminal | **XFCE Terminal** (`xfce4-terminal`) | Clean ReadVeylo-themed shell |
| Text / Notes | **Mousepad** (`org.xfce.mousepad`) | Lightweight plain-text & code editor |
| Document / PDF | **Atril** (`atril`) | Fast PDF and document reader |
| Image Viewer | **Ristretto** (`ristretto`) | Lightweight image viewing |
| Archive Manager | **Xarchiver** (`xarchiver`, `zip`, `unzip`) | Compressed archives in Thunar & desktop |
| Package Manager | **Synaptic** (`synaptic`) + `apt` | Graphical & CLI Debian package management |
| System Utilities | **Password & Login**, **About ReadVeylo OS**, **XFCE Task Manager**, **Screenshooter**, **Galculator** | Account password/autologin controls, hardware telemetry, utilities |

---

## Supported Architectures & Hardware Focus

- **Architecture:** `x86_64` (`amd64`), supporting both **UEFI** and **Legacy BIOS** boot.
- **Reference Hardware Target:** Lenovo ThinkPad L450 (Intel Core i5-5200U, Intel HD 5500 graphics, 8 GB RAM, SSD storage).
- **Virtualization Support:** Verified boot pipeline targeting QEMU (`x86_64`) prior to bare-metal hardware runs.

---

## Quick Start

1. **Test in a Virtual Machine or USB**: Download `readveylo-os-alpha-0.1.0-amd64.iso` from **[Releases](https://github.com/mayanknegi-debug/readveylo-os/releases)** and see [INSTALLATION.md](INSTALLATION.md) for non-destructive live boot via QEMU, USB flash drive, or Windows `D:\` + Grub2Win loopback.
2. **Build from Source**: See [BUILDING.md](BUILDING.md) to build [readveylo-workspace](https://github.com/mayanknegi-debug/readveylo-workspace) (`.deb`) and `readveylo-os-alpha-0.1.0-amd64.iso` inside Debian Bookworm containers.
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
- [docs/architecture.md](docs/architecture.md) — Full stack overview
- [docs/TECHNICAL_AUDIT.md](docs/TECHNICAL_AUDIT.md) — Stage A/B root-cause audit & migration record
- [docs/website-ia.md](docs/website-ia.md) — ReadVeylo OS website information architecture

---

## Official Websites & Ecosystem Links

- **[ReadVeylo OS Official Page](https://www.readveylo.site/os)** — Project home, overview, and downloads
- **[ReadVeylo Workspace Official Page](https://www.readveylo.site/app/workspace)** &bull; **[Workspace GitHub](https://github.com/mayanknegi-debug/readveylo-workspace)**
- **[ReadVeylo Platform](https://www.readveylo.site/)** — Main ReadVeylo ecosystem site
- **[NEGI SOLTECH](https://www.readveylo.site/negi-soltech)** — Developer & publisher
- **[Mayank Negi](https://mayank.readveylo.site/)** ([GitHub](https://github.com/mayanknegi-debug/) &bull; [Author Profile](https://www.readveylo.site/author/mayank-negi)) — Founder
