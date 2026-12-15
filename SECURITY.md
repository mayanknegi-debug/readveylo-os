# Security Policy — ReadVeylo OS

## Baseline Security Architecture

ReadVeylo OS (`Alpha 0.1.0`) applies standard Debian Stable security defaults:

- **Trusted Repositories:** Packages install exclusively from signed Debian 12 `bookworm` and `bookworm-security` (`security.debian.org`) mirrors.
- **Account Separation:** `root` password login is locked (`passwd -l root`). Daily interaction runs as standard user `readveylo` (or user-created accounts upon installation).
- **Network Firewall:** `ufw` is enabled with `default deny incoming` and `default allow outgoing`.
- **Unattended Updates:** `unattended-upgrades` is installed for automated security patches on persistent installations.
- **No Telemetry or Embedded Credentials:** No analytics SDKs, phone-home scripts, or hardcoded API keys are bundled in OS configurations or scripts.
- **Browser & Workspace Isolation:** Chromium and ReadVeylo Workspace run sandboxed under user privileges; ReadVeylo Workspace's `WebContentsView` isolates external web sessions from Electron Node IPC (`contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, private/loopback host blocking).

## Alpha Security Limitations

> [!WARNING]
> **Live Session `sudo` Notice:** Live boot user `readveylo` starts with default live credentials and `NOPASSWD` sudo (`/etc/sudoers.d/readveylo-os`) for live testing convenience. Before deploying ReadVeylo OS persistently for sensitive workloads, open **Settings -> Password & Login** (`readveylo-password`) to set a custom password, require login credentials, and enable `sudo` password prompts, and evaluate full-disk encryption (LUKS). ReadVeylo OS Alpha 0.1.0 has not yet undergone an independent third-party security audit.

## Reporting a Vulnerability

Do **not** open public GitHub issues for unpatched security vulnerabilities affecting ReadVeylo OS or ReadVeylo Workspace. Report security issues privately through GitHub Security Advisories on the repository or contact **[NEGI SOLTECH](https://www.readveylo.site/negi-soltech)** via `https://www.readveylo.site/` with reproduction steps, affected component/version, and impact.
