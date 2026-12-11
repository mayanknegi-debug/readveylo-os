# ReadVeylo OS — Website Information Architecture (Section 16)

This document defines the content and page hierarchy for the official **ReadVeylo OS** section on `readveylo.site` under **NEGI SOLTECH**. All copy must strictly reflect verified Alpha capabilities without unverified benchmarks or unfinished feature promises.

## 1. Site Navigation & Pages

1. **`/` (OS Overview / Home)**
   - **Hero:** ReadVeylo OS — Lightweight Debian-based desktop operating system built for calm multitasking on everyday hardware.
   - **Ecosystem Strip:** ReadVeylo OS (System) + ReadVeylo Workspace (Signature App) + Debian Stable (`bookworm`).
   - **Call to Action:** Explore ReadVeylo Workspace · Download Alpha ISO (`readveylo-os-alpha-0.1.0-amd64.iso`).
   - **Alpha Honesty Banner:** Clearly marks current release as Alpha preview suitable for VMs and test machines.

2. **`/features` (Desktop & System Features)**
   - Focused XFCE desktop (`xfwm4`, clean single top panel, virtual workspaces, LightDM login/lock).
   - Hardware-friendly resource profile built from Debian Stable repositories (`APT` + `Synaptic`).
   - NetworkManager Wi-Fi, PipeWire audio, UFW default-deny firewall, and NTFS/USB live booting support.

3. **`/workspace` (Signature Software: ReadVeylo Workspace)**
   - Cross-link to `https://www.readveylo.site/app/workspace` (`v1.0.0`).
   - Explains isolated multi-pane `WebContentsView` web workflows, local notes, custom layout presets (`Compact`, `Balanced`, `Wide`, `Custom`), full-screen mode (`F11`), and JSON backup export/import.
   - Independent `.deb` package model: crash-isolated from XFCE desktop and installable separately on Debian systems.

4. **`/screenshots` (Visual Walkthrough)**
   - LightDM greeter, default XFCE workspace layout, Whisker Menu, ReadVeylo Workspace multi-panel session, Thunar, and Terminal. *(Populated solely from verified QEMU/hardware captures.)*

5. **`/download` (Builds & Checksums)**
   - Versioned artifacts (`readveylo-os-alpha-0.1.0-amd64.iso` + `readveylo-workspace_1.0.0_amd64.deb`).
   - Explicit `SHA256` verification instructions, separate release channel labels (`Development` / `Alpha` / `Beta` / `Stable`), and legacy NEGI OS archive attribution.

6. **`/install` (Installation & Live Boot Guide)**
   - Mirrors [INSTALLATION.md](../INSTALLATION.md): VM first (QEMU/VirtualBox), Rufus/dd Live USB, persistent storage partition, Windows non-destructive NTFS loopback notes.

7. **`/docs` & `/roadmap`**
   - System architecture, Debian APT update commands, troubleshooting recovery GRUB mode, Alpha -> Beta -> 1.0 roadmap ([ROADMAP.md](../ROADMAP.md)).

8. **`/hardware` (Tested Compatibility)**
   - Links cleanly to [HARDWARE_COMPATIBILITY.md](../HARDWARE_COMPATIBILITY.md) distinguishing QEMU virtualization tests from ThinkPad L450 reference laptop status.

9. **`/contribute` & GitHub Links**
   - Links to `CONTRIBUTING.md`, `SECURITY.md`, `LICENSE` (multi-component open-source disclosures), and issue tracker.
