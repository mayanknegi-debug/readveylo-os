# Troubleshooting — NEGI OS 0.1

## System hangs or shows errors during boot
1. Reboot and select **NEGI OS — Recovery & Diagnostics (Verbose Boot)** in GRUB.
2. Inspect failed units: `systemctl --failed`
3. View boot errors: `journalctl -p err -b`

## Splash screen timeout
`plymouth-quit-wait.service` is configured with `TimeoutStartSec=12s` so a stalled service will drop to TTY/desktop rather than freezing indefinitely on the splash screen.

## Wi-Fi adapter not detected
1. Check `rfkill list` (ensure hardware/software Wi-Fi switch is unblocked).
2. Check `nmcli device status` and `dmesg | grep -i firmware`.

## WhatsApp Web shows offline
- Verify connectivity with `nmcli networking connectivity check`.
- Open Wi-Fi settings via `Super+N` or the top-right status bar.
