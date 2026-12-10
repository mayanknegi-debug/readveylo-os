# NEGI OS Architecture

**Version:** Experimental Build 0.1  
**Developer:** NEGI SOLTECH (Founded by Mayank Negi)  
**Base:** Debian Stable (`bookworm`), `x86_64`

## Stack Overview

| Layer | Component | Purpose |
|---|---|---|
| Bootloader | GRUB (BIOS + UEFI) | Live boot, persistent boot, verbose recovery mode |
| Boot Splash | Plymouth (`negi-os`) | Monochrome dot-matrix startup animation with 12s quit timeout |
| Init & Power | `systemd` + `systemd-logind` | Service management, suspend, reboot, poweroff |
| Display Server | Xorg | Hardware/VM display output (`modesetting` / `intel` / `fbdev`) |
| Window Manager | Openbox | Lightweight stacking WM with monochrome keybindings |
| Compositor | Picom (`xrender`) | Low-overhead window fade transitions |
| Desktop Shell | `negi-shell` (Python 3 + GTK3 + Cairo) | Dot-matrix canvas, clock/date, status bar, system menu |
| Primary App | Chromium (`--app=https://web.whatsapp.com/`) | Isolated WhatsApp Web window with persistent profile |
| Networking | NetworkManager (`nmcli`) + `negi-wifi` | Wi-Fi discovery, WPA/WPA2/WPA3 auth, Ethernet |
| Security | `ufw`, `unattended-upgrades`, locked `root` | Default-deny inbound firewall, standard user `negi` |
