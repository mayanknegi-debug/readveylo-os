# Roadmap — ReadVeylo OS

## Milestone 1: Alpha `0.1.0` — Stabilization & Workspace Integration (Current)
- [x] Stage A–B: Repository, root-cause failure, and ReadVeylo Workspace audit (`docs/TECHNICAL_AUDIT.md`)
- [x] Stage C–D configuration: LightDM + XFCE4 + Xorg desktop architecture replacing bare `startx` / Openbox shell
- [x] Stage E–F configuration: ReadVeylo Workspace `.deb` packaging, ReadVeylo visual identity, Plymouth theme, XFCE defaults
- [ ] Stage G validation: Reproducible CI `.deb` + ISO build, live QEMU boot & ReadVeylo Workspace verification, baseline measurements
- [ ] Physical Lenovo ThinkPad L450 hardware test pass (Wi-Fi, brightness, audio, suspend/resume, cold boot timing)

## Milestone 2: Public Alpha / Early Beta (`0.2.x`)
- [ ] Guided, non-destructive Calamares or Debian live-installer testing on dedicated spare drives (with explicit partition confirmation)
- [ ] Dual-theme light/dark toggle script synchronizing XFCE panel, GTK theme, LightDM, and ReadVeylo Workspace preferences
- [ ] ReadVeylo Workspace recent-workspace / file-association MIME handlers integrated into Thunar & XFCE launcher
- [ ] Expanded multi-laptop compatibility verification (AMD Ryzen mobile, newer Intel Gen 11–13 hardware)

## Milestone 3: Public Beta (`0.5.0`)
- [ ] Independent security review of default firewall, sudoers policy for installed systems, and session confinement
- [ ] Automated OpenQA/QEMU graphical regression test suite in CI
- [ ] Signed APT repository for seamless ReadVeylo Workspace & ReadVeylo OS branding updates

## Milestone 4: Version `1.0`
- Release only after all Beta stability, installer safety, security audit, update mechanism, and reproducible-build criteria pass cleanly.
