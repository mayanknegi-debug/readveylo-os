# Hardware Compatibility — ReadVeylo OS Alpha 0.1.0

> [!IMPORTANT]
> **Reporting Policy**: Only configurations explicitly marked **Tested** below have been verified directly. Untested hardware setups are marked **Target / Planned**.

## 1. Reference Hardware & Virtualization Status

| Target | Specs | Status | Notes |
|---|---|---|---|
| **QEMU x86_64 (`-cpu qemu64`, `-vga std`, TCG)** | 2–4 GB RAM, `bochs-drm` / `modesetting`, `virtio-net-pci` | **Verified (`Alpha 0.1.0`)** | Verified end-to-end in QEMU TCG (`1280x800`): Plymouth splash, LightDM (`seat0` single session), XFCE4 desktop, `/usr/bin/readveylo-workspace`, `0` failed systemd units, `readveylo-account-helper` custom password/`sudo`/autologin controls, and clean ACPI shutdown (`36s`) |
| **Lenovo ThinkPad L450 (Reference Laptop)** | Intel Core i5-5200U, 8 GB RAM, Intel HD 5500 (Broadwell), SATA SSD (`C:`/`D:` NTFS) | **Hardware test pending** | Host BIOS `JDET68WW (1.30 )`; bare-metal UEFI/Grub2Win test pending after QEMU validation completes |
| **Generic Intel Core i5 / i7 x86_64 Laptops** | Integrated Intel HD/UHD/Iris GPUs, Intel/Realtek/Atheros Wi-Fi | **Target / Planned** | Uses standard kernel `i915` + Xorg `modesetting` fallback + `firmware-iwlwifi`, `firmware-realtek`, `firmware-atheros`, `intel-microcode` |

---

## 2. ThinkPad L450 Test Matrix Checklist (To Be Verified On Device)

| Subsystem | Planned / Observed Behavior | Test Status |
|---|---|---|
| Boot (UEFI / Grub2Win NTFS loopback / USB) | Requires Secure Boot status check & `findiso` NTFS initramfs hook | Pending live L450 boot |
| Display (`modesetting` on Intel HD 5500, `1366x768`) | Target `xserver-xorg-video-intel` + `modesetting` | Pending live L450 boot |
| Keyboard, Touchpad (`libinput`), TrackPoint | Standard kernel + `xserver-xorg-input-libinput` | Pending live L450 boot |
| Wi-Fi & Ethernet | `NetworkManager` + `nm-applet` + `firmware-iwlwifi` | Pending live L450 boot |
| Audio (`pipewire`, `alsa-utils`, HDA) | `pipewire-pulse` + `xfce4-pulseaudio-plugin` | Pending live L450 boot |
| Brightness & Battery Reporting | `upower` + `xfce4-power-manager-plugins` | Pending live L450 boot |
| Sleep / Resume (`mem`) | Hardware-dependent (`systemd-logind` / ACPI S3) | Pending live L450 boot (often unsupported in TCG VMs) |
| Shutdown & Restart | `systemctl poweroff` / `systemctl reboot` via LightDM/XFCE | Shutdown verified in QEMU (`36s` ACPI exit); Restart & L450 pending |

---

## 3. Known Limitations

- **Proprietary NVIDIA / Out-of-tree Broadcom Wi-Fi:** Not bundled in the minimal Alpha ISO (`firmware-linux-free`, Intel, Realtek, and Atheros firmware are included).
- **Virtual Machine Suspend (Sleep):** Software-emulated VMs typically do not expose full ACPI S3 suspend/resume; use physical ThinkPad hardware to evaluate sleep/resume behavior.
- **No Automated Host Disk Installer Yet:** Safe manual live/USB/loopback booting is supported first; guided disk installation is planned for later milestones.
