# Hardware Compatibility — Experimental Build 0.1

## Target Hardware Profile
- **CPU**: x86_64 (tested target: Intel Core i5 6th–11th Gen and equivalent)
- **GPU**: Integrated Intel graphics (uses Xorg `modesetting` / `intel`), fallback `fbdev` / `vesa`
- **RAM**: 8 GB recommended (4 GB minimum for Chromium + WhatsApp Web)
- **Storage**: SSD or USB 3.0 flash drive

## Included Firmware
- `firmware-linux-free`
- `firmware-iwlwifi` (Intel Wi-Fi)
- `firmware-realtek` (Realtek Wi-Fi/Ethernet)
- `firmware-atheros` (Qualcomm Atheros Wi-Fi)

## Known Limitations
- **Virtual Machine Suspend (Sleep)**: Many hypervisors (QEMU without ACPI S3 enabled, or certain nested VMs) do not expose `/sys/power/state` `mem` sleep. `negi-power` detects this and reports the limitation rather than faking sleep.
- **Proprietary Broadcom / NVIDIA**: Not included in Build 0.1 to keep the image minimal and focused on Intel-based laptops.
