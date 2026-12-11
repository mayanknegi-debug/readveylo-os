# Performance Benchmarks — ReadVeylo OS Alpha 0.1.0

> [!IMPORTANT]
> **Measurement Policy**: No estimated or fabricated metrics are reported. Targets below are engineering goals on the Lenovo ThinkPad L450 reference machine (`i5-5200U / 8 GB RAM / SSD`). Recorded results distinguish virtualization (QEMU TCG) from bare-metal hardware runs.

## Engineering Targets vs Observed Measurements

| Metric | Measurement Command | Target (ThinkPad L450 SSD) | QEMU `11.1.0` TCG (`-cpu qemu64 -m 2048`) | Physical ThinkPad L450 |
|---|---|---|---|---|
| Boot Time (userspace + kernel) | `systemd-analyze` | `< 30 s` | _Pending Alpha 0.1.0 run_ | _Pending hardware run_ |
| Idle RAM (`free -m`) | `free -m` | `< 700 MB` | _Pending Alpha 0.1.0 run_ | _Pending hardware run_ |
| Idle CPU (`vmstat 1 2`) | `vmstat 1 2` | `< 5%` | _Pending Alpha 0.1.0 run_ | _Pending hardware run_ |
| Running Systemd Services | `systemctl list-units --type=service --state=running \| wc -l` | Minimal baseline | _Pending Alpha 0.1.0 run_ | _Pending hardware run_ |
| Workspace Launch Time | Timed launch in desktop session | Responsive `< 3 s` (SSD) | _Pending Alpha 0.1.0 run_ | _Pending hardware run_ |
| ISO File Size | `stat -c %s readveylo-os-alpha-0.1.0-amd64.iso` | `< 1.4 GB` | _Pending Alpha 0.1.0 CI build_ | N/A |

Run `./tests/verify-system.sh` inside a booted ReadVeylo OS session and record genuine observed outputs above.
