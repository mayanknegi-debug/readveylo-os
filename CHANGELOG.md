# Changelog

All notable engineering milestones in **ReadVeylo OS** (formerly NEGI OS Experimental Build 0.1).

## [Alpha 0.1.0] - 2026-12-14 (Repository Decoupling, Polish & Public Release Prep)

### Improvements
- **Decoupled Dual-Repository Architecture:** Separated **ReadVeylo Workspace** into its own standalone open-source MIT repository (`mayanknegi-debug/readveylo-workspace`) and updated `scripts/build-workspace-deb.sh` and `.github/workflows/build-iso.yml` to build directly from `mayanknegi-debug/readveylo-workspace`.
- **Utility Window Polish:** Added ReadVeylo geometric application icons to `readveylo-about` and `readveylo-password` GTK windows (`readveylo-mark-64.png`) and added `.gitattributes` enforcing LF endings across all Linux scripts and configs.
- **Visual Documentation:** Added ReadVeylo OS hero banner and verified QEMU boot/desktop screenshots under `docs/images/`.

## [Alpha 0.1.0] - 2026-12-13 (Shutdown Reliability & Custom Password Update)

### Fixes & Security Additions
- **Shutdown & NTFS Live Unmount Fixes:** Updated `config/system/initramfs-hook-ntfs` so `ntfs-3g` executes via `bash -c 'exec -a @ntfs-3g ...'` (`argv[0]` starting with `@` excludes the NTFS FUSE daemon from `systemd-shutdown`'s early kill loop until `/run/live/findiso` unmounts cleanly), added `noeject` and `nottyautologin` to kernel boot parameters, added Bookworm PolicyKit JavaScript rules (`/etc/polkit-1/rules.d/50-readveylo-power.rules`), set `SaveOnExit=false` / `PromptOnLogout=true` / `LockCommand=light-locker-command --lock` in `xfce4-session.xml`, and fixed `plymouth-quit-wait.service` timeout handling.
- **Custom Password & Login Security Utility:** Added `readveylo-password` (`Password & Login` GUI under XFCE Settings Manager, Whisker Menu, and `About ReadVeylo OS`), privileged helper `readveylo-account-helper`, and Polkit action `org.readveylo.account.configure` allowing users to set a custom password and toggle LightDM autologin and `sudo` password prompts.

## [Alpha 0.1.0] - 2026-12-11 (Stage C-H Implementation)

### Architecture & Boot Reliability
- Renamed product identity from NEGI OS to **ReadVeylo OS** (`Alpha 0.1.0`), published by **NEGI SOLTECH**.
- Archived legacy Openbox + `negi-shell` components safely under `legacy/negi-os-shell/`.
- Transitioned active display architecture to **LightDM (`lightdm-gtk-greeter`) + Xorg + XFCE4** (`xfwm4`, `xfce4-panel`, `xfdesktop4`, `xfce4-session`, `xfce4-whiskermenu-plugin`, `xfce4-power-manager`, `thunar`), replacing fragile `tty1` `agetty` + bare `startx` session scripts.
- Preserved proven NTFS `findiso` initramfs support (`ntfs-3g`, `fuse`, `/sbin/mount.ntfs`), `zstd` SquashFS/initramfs compression, `user-setup`/`locales`, `NetworkManager`, `PipeWire`, and `UFW`.
- Fixed GRUB menu ASCII rendering (`0200-grub-menu.hook.binary`) to avoid `[?]` character glyph issues in SeaBIOS/VGA.

### Signature Software & Productivity Ecosystem
- Added Linux `.deb` build support (`electron-builder.json`, cross-platform runtime reporting in `preload.cjs`, `tauri.ts`, `brand.ts`) to **ReadVeylo Workspace** (`v1.0.0`) and integrated automated `node:22-bookworm` `.deb` packaging (`scripts/build-workspace-deb.sh`).
- Configured default applications: ReadVeylo Workspace, Chromium, Thunar (`thunar-archive-plugin`, `gvfs`, `udisks2`), XFCE Terminal, Mousepad, Atril, Ristretto, Xarchiver, Galculator, and Synaptic.
- Added ReadVeylo visual identity assets (`branding/generate_assets.py`), Plymouth boot theme (`readveylo-os`), LightDM greeter styling, ReadVeylo dark/light wallpapers, GTK/XFCE panel defaults, and `readveylo-about` system info utility.

### Documentation & Tooling
- Added `docs/TECHNICAL_AUDIT.md`, `BUILDING.md`, `INSTALLATION.md`, `HARDWARE_COMPATIBILITY.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `ROADMAP.md`, `docs/website-ia.md`, and multi-component `LICENSE` notices.

## [0.1 Experimental (Legacy NEGI OS)] - 2026-12-10 to 2026-12-11
- Initial Debian 12 Bookworm live-build proof of concept (`D:\negi-os-0.1-amd64.iso`).
- Resolved early NTFS initramfs `findiso` boot failure, missing `user-setup`/`locales`, and `python3-gi-cairo` GUI errors.
