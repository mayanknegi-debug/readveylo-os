# Contributing to ReadVeylo OS

Contributions to **[ReadVeylo OS](https://www.readveylo.site/os)** by **[NEGI SOLTECH](https://www.readveylo.site/negi-soltech)** (founded by **[Mayank Negi](https://mayank.readveylo.site/)**) are welcome!

## Engineering Principles

1. **Stay Grounded in Debian Stable:** Prefer official Debian 12 (`bookworm`) packages and standard mechanisms (`APT`, `systemd`, `LightDM`, `XFCE`, `NetworkManager`) instead of fragile custom daemons.
2. **Keep ReadVeylo Workspace Modular:** Changes to the productivity app belong in its independent repository ([mayanknegi-debug/readveylo-workspace](https://github.com/mayanknegi-debug/readveylo-workspace)) and are packaged cleanly as a `.deb`. The OS desktop must continue operating normally even if an application exits or crashes.
3. **Never Hide Failures:** Preserve diagnostic logs (`/var/log/Xorg.0.log`, `lightdm.log`, `journalctl`, verbose GRUB boot mode).
4. **Honest Testing & Benchmarks:** Never fabricate test results, benchmarks, or hardware compatibility claims. Clearly separate QEMU TCG runs from real hardware runs.
5. **Respect Multi-Component Licensing:** Keep [LICENSE](LICENSE) and upstream attribution accurate for every added dependency.

## Development Workflow

1. Fork the repository and create a topic branch from `main`.
2. Make modular changes with clear docstrings/comments explaining *why*, not just *what*.
3. Run repository validation before committing:
   ```bash
   python3 branding/generate_assets.py
   python3 tests/validate_repo.py
   ```
4. If modifying [ReadVeylo Workspace](https://github.com/mayanknegi-debug/readveylo-workspace), verify in its repository:
   ```bash
   npm ci && npm run typecheck && npm run build
   ```
5. Verify your ISO build in CI or a local `debian:bookworm` container, boot the output in QEMU (`./scripts/test-qemu.sh`), and include observed test results in your PR description.

Please also follow our [Code of Conduct](CODE_OF_CONDUCT.md) and report security vulnerabilities privately via [SECURITY.md](SECURITY.md).
