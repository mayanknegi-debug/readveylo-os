# NEGI OS Installation & Live Boot Guide

> [!CAUTION]
> **Safety Warning**: Never run `dd`, `mkfs`, or disk partitioning commands against your Windows system drive. Always test NEGI OS in a virtual machine or live USB first.

## 1. Virtual Machine Testing (Recommended First Step)

Boot `build/negi-os-0.1-amd64.iso` in QEMU (`./scripts/test-qemu.sh`), VirtualBox, or VMware with:
- 2–4 GB RAM
- 2 vCPUs
- Standard VGA / VirtIO GPU
- NAT or bridged networking

## 2. Bootable USB Drive (Non-Destructive Live Session)

Write the hybrid ISO to a USB flash drive using Rufus (Windows, DD mode) or `dd` (Linux, replacing `/dev/sdX` with your verified USB device):

```bash
sudo dd if=build/negi-os-0.1-amd64.iso of=/dev/sdX bs=4M status=progress oflag=sync
```

## 3. Booting Directly from `D:\` Without a USB Drive (Grub2Win)

After building and VM-testing `negi-os-0.1-amd64.iso`:

1. Copy the ISO to the root of your `D:` drive: `D:\negi-os-0.1-amd64.iso`.
2. Install **Grub2Win** on Windows (do not modify partitions).
3. In Grub2Win, go to **Manage Boot Menu → Add A New Entry → Type: Custom Code** and paste the contents of [boot/grub/grub2win-negi-os.cfg](../boot/grub/grub2win-negi-os.cfg).
4. On reboot, select **Grub2Win → NEGI OS** to boot NEGI OS, or **Windows** to boot Windows.
5. Note: Secure Boot may need to be disabled in BIOS for custom GRUB2 ISO loopback booting.

## 4. Persistent Storage (Optional)

To enable persistent user storage (including saved WhatsApp Web sessions and Wi-Fi profiles) on a live USB:
1. Create a second ext4 partition on the USB drive labeled `persistence`.
2. Add a `persistence.conf` file inside that partition containing `/ union`.
3. Select **NEGI OS — Live with Persistent Storage** at the GRUB menu.
