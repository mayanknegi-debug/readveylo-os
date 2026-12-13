# Installing & Booting ReadVeylo OS (Alpha 0.1.0)

> [!CAUTION]
> **Safety Warning**: Never run `dd`, `mkfs`, or partitioning tools against your primary Windows or host OS disk. ReadVeylo OS `0.1.0-alpha` intentionally disables automatic disk wiping (`--debian-installer false`) until a safe guided installer is thoroughly tested.

---

## 1. Non-Destructive Virtual Machine Test (Recommended First Step)

Boot `readveylo-os-alpha-0.1.0-amd64.iso` in QEMU, VirtualBox (with Intel VT-x / AMD-V enabled in BIOS), or VMware using:
- **RAM:** 2048–4096 MB
- **CPU:** 2+ cores (`x86_64`)
- **Video:** Standard VGA or VirtIO GPU (`1280x800` or `1366x768`)
- **Network:** NAT / User-mode networking

From Linux:
```bash
./scripts/test-qemu.sh build/readveylo-os-alpha-0.1.0-amd64.iso
```

---

## 2. Bootable USB Drive (Live Session)

Write the hybrid ISO to a verified empty USB flash drive using **Rufus** (`DD Image` mode on Windows) or `dd` on Linux (replace `/dev/sdX` carefully):

```bash
# Verify checksum first
sha256sum -c readveylo-os-alpha-0.1.0-amd64.iso.sha256

# Write non-destructively to verified USB target
sudo dd if=readveylo-os-alpha-0.1.0-amd64.iso of=/dev/sdX bs=4M status=progress oflag=sync
```

---

## 3. Booting from a Windows NTFS Partition Without USB (Grub2Win)

ReadVeylo OS embeds `ntfs-3g`, `fuse`, and custom `mount.ntfs` support inside `initrd.img` so `live-boot` `findiso=` can locate the ISO on NTFS partitions cleanly:

1. Place the verified ISO at the root of your secondary partition, e.g. `D:\readveylo-os-alpha-0.1.0-amd64.iso`.
2. In **Grub2Win -> Manage Boot Menu -> Add A New Entry -> Type: Custom Code**, use [boot/grub/grub2win-readveylo-os.cfg](boot/grub/grub2win-readveylo-os.cfg), checking that the `vmlinuz-*` and `initrd.img-*` filenames match `/live/` inside the built ISO.
3. Keep Windows untouched as the primary entry so you can reboot back to Windows at any time.

---

## 4. Persistent Live Storage (USB)

To retain installed apps, ReadVeylo Workspace backups/panels, and Wi-Fi profiles across reboots on a live USB:
1. Create a second `ext4` partition on the USB drive labeled `persistence`.
2. Create `persistence.conf` at the root of that partition containing:
   ```text
   / union
   ```
3. Choose **ReadVeylo OS - Live with Persistent Storage** at the GRUB menu.

---

## 5. Installing Applications & Updating

ReadVeylo OS stays 100% compatible with standard Debian Stable repositories:
- **GUI:** Open **Synaptic Package Manager** from the ReadVeylo Whisker Menu.
- **CLI:**
  ```bash
  sudo apt update
  sudo apt upgrade
  sudo apt install <package-name>
  ```
- **Local `.deb` packages (including standalone ReadVeylo Workspace updates):**
  ```bash
  sudo apt install ./readveylo-workspace_1.0.0_amd64.deb
  ```

---

## 6. Live Session Credentials, Custom Password & Recovery

- **Default live username:** `readveylo` (autologin enabled into XFCE via LightDM; default password `readveylo`).
- **Set a custom password:** Open **Password & Login** from the Whisker Menu (`Settings -> Password & Login`) or from **About ReadVeylo OS** to set your own custom password, require a password on the LightDM login screen, and optionally require a password for `sudo` administrator commands. When booted with **Persistent Storage**, custom password and login-lock choices persist across reboots.
- **Root login:** Locked by default (`sudo` enabled for `readveylo`).
- **Recovery boot:** Choose **ReadVeylo OS - Recovery & Diagnostics (Verbose Boot)** in GRUB, or press `Ctrl+Alt+F2` to inspect logs via `journalctl -p err -b` and `systemctl --failed`.
