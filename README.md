# NEGI OS — Experimental Build 0.1

**Developed by NEGI SOLTECH**  
**Led and founded by Mayank Negi**

NEGI OS is an original, minimal, bootable x86_64 desktop operating system built on **Debian Stable (`bookworm`)**. It is designed around a strict monochrome (`#000000` / `#FFFFFF`) dot-matrix visual identity, low idle resource usage, fast startup, and a distraction-free workspace centered on **WhatsApp Web** and essential system controls.

> [!NOTE]
> **Experimental Status**: This is Experimental Build 0.1. It is not an enterprise-certified product and is intended for testing in virtual machines and on secondary/test hardware before any persistent installation.

---

## Key Features

- **Boot Experience**: Silent Linux kernel boot transitioning into an original **Plymouth** animated dot-matrix NEGI OS splash screen, with a GRUB recovery/troubleshooting mode and automatic splash timeout protection.
- **Minimal Monochrome Desktop**: Built on **Xorg + Openbox + Picom** with a custom lightweight GTK3/Cairo desktop shell featuring a large digital clock, date, dot-pattern wallpaper, and a clean system status bar.
- **WhatsApp Web Integration**: Dedicated **Chromium** application-mode window (`https://web.whatsapp.com/`) with persistent user profile, standard QR-code login, and offline connectivity detection.
- **Essential System Controls**: Real `systemd-logind` **Sleep**, **Restart** (with confirmation), **Shutdown** (with confirmation), and **Cancel** actions.
- **Connectivity**: **NetworkManager** (`nmcli`) integration with a monochrome Wi-Fi discovery, authentication, and connection manager, plus Ethernet support.
- **Maintenance & Files**: Accessible via keyboard shortcuts or the system menu—`pcmanfm` file manager, display resolution (`xrandr`), audio controls, battery status (`upower`), and journal/error logs.

---

## Project Structure

```text
negi-os/
├── README.md
├── LICENSE
├── docs/
│   ├── architecture.md
│   ├── benchmarks.md
│   ├── build-guide.md
│   ├── hardware-compatibility.md
│   ├── installation.md
│   └── troubleshooting.md
├── branding/
│   ├── icons/
│   ├── logo/
│   ├── typography/
│   └── wallpaper/
├── boot/
│   ├── grub/
│   └── plymouth/
├── desktop/
│   ├── openbox/
│   ├── picom/
│   ├── system-panel/
│   └── wallpaper/
├── applications/
│   └── whatsapp/
├── network/
├── power/
├── config/
│   └── live-build/
├── scripts/
├── tests/
└── build/
```

---

## Quick Start (Building the Bootable ISO)

Building a Debian Live ISO requires a **Debian/Ubuntu x86_64 Linux environment** (native Linux, Linux VM, or WSL2 with systemd/loopback support) with `live-build`, `debootstrap`, `xorriso`, and `squashfs-tools` installed.

```bash
# 1. Verify build host prerequisites
sudo ./scripts/check-env.sh

# 2. Build the NEGI OS Experimental Build 0.1 x86_64 ISO
sudo ./scripts/build-iso.sh

# 3. Test the resulting ISO in QEMU (non-destructive live boot)
./scripts/test-qemu.sh
```

The generated ISO will be placed in `build/negi-os-0.1-amd64.iso`.

See [docs/build-guide.md](docs/build-guide.md) and [docs/installation.md](docs/installation.md) for full instructions.
