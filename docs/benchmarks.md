# NEGI OS Performance Benchmarks — Experimental Build 0.1

> [!IMPORTANT]
> **Measurement Policy**: No fabricated numbers are reported here. Run `tests/verify-system.sh` inside a booted NEGI OS VM or target laptop and record the observed measurements below.

## Benchmark Template

| Metric | Command | Target (i5 / 8GB) | Measured Result |
|---|---|---|---|
| Boot Time | `systemd-analyze` | < 15s (SSD) | _Pending live ISO run_ |
| Running Services | `systemctl list-units --type=service --state=running \| wc -l` | < 25 | _Pending live ISO run_ |
| Idle RAM | `free -m` | < 450 MB | _Pending live ISO run_ |
| Idle CPU | `vmstat 1 2` | < 3% | _Pending live ISO run_ |
| RAM w/ WhatsApp Open | `free -m` | < 1.2 GB | _Pending live ISO run_ |
