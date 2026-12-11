# Troubleshooting - ReadVeylo OS Alpha 0.1.0

## Boot hangs or displays startup errors
1. Reboot and select **ReadVeylo OS - Recovery & Diagnostics (Verbose Boot)** in GRUB.
2. Check failed systemd units: `systemctl --failed`
3. Inspect boot errors: `journalctl -p err -b`
4. Review Xorg and LightDM logs:
   ```bash
   cat /var/log/Xorg.0.log
   sudo cat /var/log/lightdm/lightdm.log
   ```

## Splash screen timeout
`plymouth-quit-wait.service` is capped with `TimeoutStartSec=5s` so slow devices hand off to LightDM instead of hanging indefinitely on boot splash. Press `Esc` during splash to inspect kernel/systemd messages live.

## Display manager or black screen after login
1. Switch to console VT2 with `Ctrl+Alt+F2` (login `readveylo` / `readveylo`).
2. Check LightDM status: `systemctl status lightdm`
3. Check user session log: `cat ~/.xsession-errors`

## ReadVeylo Workspace launch check
Run directly from Terminal to inspect console logs:
```bash
readveylo-workspace
```
Note: Inside restricted container environments without kernel user namespaces, `readveylo-workspace --no-sandbox` may be required; on standard Debian Bookworm live/installed systems, default launch uses sandbox cleanly.

## Wi-Fi not detected
1. Check `rfkill list` for hardware/software airplane switches.
2. Check `nmcli device status` and `dmesg | grep -i firmware`.
