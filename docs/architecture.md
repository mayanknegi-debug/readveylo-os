# ReadVeylo OS Architecture (`Alpha 0.1.0`)

**Developer & Publisher:** NEGI SOLTECH (Founded by Mayank Negi)  
**Foundation:** Debian Stable 12 (`bookworm`), `x86_64` (`amd64`)  

## System Stack Overview

| Layer | Component | Purpose |
|---|---|---|
| Bootloader | GRUB (`grub-pc` + `grub-efi`) | Live desktop boot, persistent mode, verbose diagnostics mode |
| Initramfs | `initramfs-tools` (`ntfs-3g`, `fuse`, `zstd`) | Fast decompression and NTFS `findiso` loopback mounting |
| Boot Splash | Plymouth (`readveylo-os`) | Calm Deep Slate startup screen with `5s` quit timeout protection |
| Service & Power | `systemd` + `systemd-logind` + `upower` | Hardware power states (suspend, reboot, poweroff), battery telemetry |
| Display Manager | `lightdm` + `lightdm-gtk-greeter` | Proper PAM graphical seat login, autologin, greeter fallback, screen lock (`light-locker`) |
| Display Server | `xorg` (`modesetting` / `intel` / `fbdev` / `vesa`) | Broad laptop GPU compatibility including Intel HD 5500 & QEMU VGA |
| Desktop Environment | **XFCE 4.18** (`xfwm4`, `xfce4-panel`, `xfdesktop4`, `xfce4-whiskermenu-plugin`) | Lightweight multi-window productivity desktop with virtual workspaces |
| Signature Software | **ReadVeylo Workspace** (`v1.0.0` `.deb`) | Electron + React workspace with isolated `WebContentsView` web panes & local notes |
| File & Productivity | `thunar`, `chromium`, `xfce4-terminal`, `mousepad`, `atril`, `ristretto`, `xarchiver`, `synaptic` | Curated non-bloated desktop utility set |
| Networking | `NetworkManager` (`nm-applet`, `nmcli`) + Intel/Realtek/Atheros firmware | Reliable Wi-Fi, Ethernet, VPN, and automatic reconnect |
| Audio | `pipewire` + `wireplumber` + `pavucontrol` | Low-latency desktop & browser audio |
| Security | `ufw`, `unattended-upgrades`, locked `root`, `policykit-1-gnome` | Default-deny inbound firewall and standard Debian security updates |
