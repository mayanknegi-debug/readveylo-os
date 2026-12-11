# Technical Audit & Baseline Architecture Report (Stage A / Stage B)

**Project Transition:** `NEGI OS` (Experimental Build 0.1) -> **ReadVeylo OS** (Alpha 0.1.0)  
**Publisher:** NEGI SOLTECH (Founder: Mayank Negi)  
**Signature Software:** ReadVeylo Workspace (`v1.0.0`, `com.negisoltech.readveylo`)  
**Audit Date:** 2026-12-11  

---

## 1. Existing OS Repository Baseline (`D:\negi-os`, commit `139e225`)

| Layer | Inspected Configuration / Path | Observed Status |
|---|---|---|
| Base distribution | Debian 12 (`bookworm`, `amd64`) via `config/live-build/auto/config` | Functional (`debian:bookworm` container build passes CI) |
| Live-build options | `--apt-recommends false`, `--security false`, `--source false`, `--debian-installer false`, `zstd` level 12 SquashFS, `grub-pc,grub-efi` | Preserved for Stage C; `live-build` outputs `iso-hybrid` |
| Kernel & initramfs | Debian `6.1.0-58-amd64`; `config/system/initramfs-hook-ntfs`, `initramfs-modules`, `initramfs-fastboot.conf` | Injects `ntfs3`, `fuse`, `ntfs-3g`, `mount.ntfs` wrapper for NTFS `findiso` booting |
| Bootloader | `config/live-build/hooks/0200-grub-menu.hook.binary`, `boot/grub/grub2win-negi-os.cfg` | Boots live ISO cleanly; UTF-8 glyphs (`—`, box border) render as `[?]` in VGA GRUB without unicode font / ASCII fallback |
| Boot splash | `boot/plymouth/negi-os.plymouth`, `boot/plymouth/negi-os.script` | Renders monochrome 15-dot splash in QEMU at `1280x800`; `plymouth-quit-wait.service` capped at `4s` |
| Display manager | **None** (`config/system/tty1-autologin.conf` + `config/system/skel-bash_profile` + `skel-xinitrc`) | Fragile bare `agetty --autologin negi` -> `startx` pipeline; lacks LightDM PAM seat management, greeter recovery, lock screen |
| Desktop & WM | `xorg`, `openbox`, `picom`, `desktop/system-panel/negi_shell.py` (`Gdk.WindowTypeHint.DESKTOP` fullscreen GTK3 window) | Custom single-window shell; lacks multi-window taskbar, standard XFCE panel/settings/tray/virtual desktop UX |
| User & security | User `negi` (`uid=1000`), locked `root`, `ufw` default-deny incoming, `unattended-upgrades`, `NetworkManager`, `pipewire` | Functional baseline; CI validates scripts cleanly under `Xvfb :99` |
| Build pipeline | `.github/workflows/build-iso.yml`, `scripts/build-iso.sh` | Reproducible CI build in `debian:bookworm`; outputs `build/negi-os-0.1-amd64.iso` + `.sha256` |

---

## 2. Investigated Root Causes of Prior Boot & Graphical Failures

Inspection of git history (`8db4e7c` -> `139e225`), live-build hooks, CI runs (`48794024104`), and live QEMU `11.1.0` TCG boot tests of `D:\negi-os-0.1-amd64.iso` identified the following verified causes:

1. **First ISO loading stall / `"unable to find a medium containing live file system"` (`8db4e7c`):**
   - Debian 12 kernel `6.1` does not include writable/mounted `ntfs3` fallback automatically inside default `live-boot` initramfs, and `--apt-recommends false` skipped `ntfs-3g`. Booting ISO loopback from Windows `D:\` (NTFS) failed until `62badd9` and `b9f06af` added `fuse`, `ntfs-3g`, and `/sbin/mount.ntfs`.
2. **System booting into a text console / incomplete startup (`8db4e7c`):**
   - `live-config` only *Recommends* `user-setup` and `locales`. With `--apt-recommends false`, `user-setup` was omitted, causing `0030-user-setup` to fail creating user `negi`. Consequently `agetty --autologin negi` and `startx` fell back to text prompts. Resolved in `874bf93` by explicitly adding `user-setup`, `locales`, and pre-creating `uid=1000`.
3. **Black screen with working keyboard input:**
   - Openbox `autostart` paints the X root window solid black (`xsetroot -solid "#000000"`) before launching `negi-shell`. Earlier builds crashed in `negi_shell.py` due to missing `python3-gi-cairo` and `Gdk.Screen.get_default()` assumptions (`72ff30c`), leaving Openbox running with active keybinds (`Super+T`, `Alt+F4`, TTY switching) over a solid black screen.
   - Live QEMU probing of `D:\negi-os-0.1-amd64.iso` (`-cpu qemu64 -m 2048 -smp 2`) confirmed:
     - GRUB displays at `800x600` (showing `[?]` glyphs for UTF-8 box characters).
     - Plymouth renders cleanly at `1280x800` (`shot_075s.png` / `shot_155s.png`).
     - `tty1` autologins `negi` (`shot_175s.png` -> `shot_195s.png`) and invokes `startx`.
     - Immediately after Xorg starts (`shot_203s.png` / `shot_205s.png`), the display sits at a black Xorg root cursor without desktop shell chrome rendered during initial session startup.
4. **Absence of Standard Desktop Infrastructure:**
   - Bare `startx` in `.bash_profile` bypasses `LightDM` session initialization (`graphical.target`, PAM session registration, clean greeter fallback on X session exit, screen locking), and Openbox + `negi_shell.py` cannot fulfill multi-window productivity ergonomics without switching to **XFCE + LightDM**.

---

## 3. Host & Target Hardware Baseline

- **Development / Reference Laptop:** Lenovo ThinkPad L450, BIOS `JDET68WW (1.30 )` (2018-09-17), SATA SSD (`C:` / `D:` NTFS), Grub2Win `3.0.5.6` EFI on `C:\grub2`, Windows 10 Home Build 18363 (no WSL2).
- **Virtualization Environment:** BIOS `VT-x` is disabled on the host (`VERR_VMX_MSR_ALL_VMX_DISABLED` in VirtualBox; WHPX unavailable in QEMU). **`D:\qemu\qemu-system-x86_64.exe` (QEMU `11.1.0`) with `-cpu qemu64` TCG software emulation** works non-destructively for headless screenshot & serial boot verification (though CPU-bound decompression makes boot time inside TCG non-representative of bare-metal ThinkPad SSD speed).

---

## 4. Existing ReadVeylo Workspace Application Audit (`C:\Users\tttt\3D Objects\readveylo software`)

| Property | Observed Detail |
|---|---|
| Product & Version | `ReadVeylo Workspace` v1.0.0 (`com.negisoltech.readveylo`, `NEGI SOLTECH`) |
| Primary Runtime | **Electron `^45.5.0`** (`electron/main.cjs`, `electron/preload.cjs`) |
| Frontend Stack | React `19.3.1`, TypeScript `7.0.2` (`tsc --noEmit` exits `0`), Vite `8.4.0`, Tailwind CSS `4.3.5`, `react-router-dom`, `lucide-react` |
| Core Feature Mechanism | Multi-panel workspace layouts (`Compact`, `Balanced`, `Wide`, `Custom`), Markdown/local Notes (`NotesPanelContent`), embedded live browser panes via Electron `WebContentsView` (`partition: 'readveylo-web-session'`, `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, private/local IP blocking, `fullscreen` permission grant), JSON backup export/import, Light/Dark themes |
| Secondary Target | `src-tauri/` (`tauri` v2) exists alongside Electron; Tauri path falls back to popup/iframe in browser preview, whereas Electron provides native `WebContentsView` multi-pane embedding |
| Assets | `electron/icon.png` (256x256 PNG), `src/assets/readveylo-mark.svg`, `public/favicon.svg` |
| **Linux / OS Integration Gaps** | 1. `electron-builder.json` configures only `"win"` (`appx`, `nsis`); no `"linux"` target (`.deb`, icon set, `.desktop` metadata, Debian dependencies) is defined.<br>2. `src/lib/tauri.ts` and `src/pages/AboutPage.tsx` hardcode `"Windows (Electron Chromium)"` / `"Windows (WebView2 target)"`; `src/lib/brand.ts` hardcodes `"Windows desktop workspace"`.<br>3. Requires `.deb` packaging verification on Debian 12 Bookworm (`libgtk-3-0`, `libnss3`, `libasound2`, `libnotify4`, `libxtst6`, `libgbm1`, `chrome-sandbox` permissions / X11 launch validation under `Xvfb` and `XFCE`). |

---

## 5. Proposed Minimal Stage C–H Migration Plan

1. **Stage C–D (Core Debian + LightDM + XFCE4 Stabilization):**
   - Preserve proven `bookworm` base, `zstd` SquashFS/initramfs, `initramfs-hook-ntfs`, `user-setup`/`locales`, `ufw`, `NetworkManager`, `pipewire`, and `chromium`.
   - Switch active desktop stack from bare `startx`/Openbox/`negi-shell` to **LightDM + `lightdm-gtk-greeter` + XFCE4** (`xfwm4`, `xfce4-panel`, `xfdesktop4`, `xfce4-session`, `xfce4-power-manager`, `xfce4-whiskermenu-plugin`, `network-manager-gnome`, `thunar`, `mousepad`, `atril`, `ristretto`, `xarchiver`, `xfce4-terminal`, `xfce4-taskmanager`, `xfce4-screenshooter`, `synaptic`, `policykit-1-gnome`).
   - Archive legacy NEGI OS Openbox/`negi-shell` components cleanly under `legacy/negi-os-shell/` rather than destroying history, while removing the `tty1` `startx` override so `graphical.target` + LightDM manage Xorg seat login (`readveylo` live user, UID `1000`) cleanly.
   - Fix GRUB binary hook formatting (`0200-grub-menu.hook.binary`) to eliminate `[?]` glyph corruption.
   - Validate headless LightDM/XFCE session and binaries in CI `Xvfb`.

2. **Stage E (Genuine ReadVeylo Workspace `.deb` Packaging & Integration):**
   - Add cross-platform OS platform reporting + Linux `.deb` config to `ReadVeylo Workspace` (keeping Windows compatibility untouched).
   - Mirror the clean source under `apps/readveylo-workspace/` as a self-contained Debian package build input (no `node_modules` or build caches committed), built in CI (`electron-builder --linux deb` -> `readveylo-workspace_1.0.0_amd64.deb`).
   - Pre-install the `.deb` in `config/live-build/packages.chroot/` so APT resolves dependencies automatically inside the ISO chroot, AND publish `readveylo-workspace_1.0.0_amd64.deb` alongside the ISO as an independent package artifact.
   - Validate `readveylo-workspace` desktop entry, launcher icon, panel shortcut, and X11 launch inside `Xvfb` + `QEMU`.

3. **Stage F (Unified ReadVeylo OS Identity & XFCE Cohesion):**
   - Rebrand `os-release`, GRUB entries, Grub2Win reference config, Plymouth animation (ReadVeylo "V" geometric emblem + Warm Alabaster / Deep Slate Cobalt palette), LightDM greeter, dual-mode XFCE wallpapers, clean XFCE top/bottom panel layout, GTK dark/light styling, default `xfce4-terminal` appearance, and an About ReadVeylo OS helper.

4. **Stage G & H (Build, Verify & Open-Source Documentation):**
   - Build `build/readveylo-os-alpha-0.1.0-amd64.iso` (never overwriting `D:\negi-os-0.1-amd64.iso`) via GitHub Actions.
   - Download and boot `readveylo-os-alpha-0.1.0-amd64.iso` in `D:\qemu\qemu-system-x86_64.exe` end-to-end; capture desktop/application screenshots and actual metrics (`free -m`, `systemd-analyze`, `systemctl --failed`, Thunar, Terminal, Chromium, ReadVeylo Workspace).
   - Deliver all Section 15/16 public open-source docs with accurate multi-component licensing (`LICENSE`, `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `CHANGELOG.md`, `INSTALLATION.md`, `BUILDING.md`, `HARDWARE_COMPATIBILITY.md`, `ROADMAP.md`, `docs/website-ia.md`).
