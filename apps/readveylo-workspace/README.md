# ReadVeylo Workspace (OS Integration Mirror)

This directory contains a clean, independently maintainable build mirror of **ReadVeylo Workspace** (`v1.0.0`, `com.negisoltech.readveylo`) by **NEGI SOLTECH**.

During ReadVeylo OS image construction, [scripts/build-workspace-deb.sh](../../scripts/build-workspace-deb.sh) compiles the application inside Debian 12 Bookworm (`node:22-bookworm`) and outputs `build/packages/readveylo-workspace_1.0.0_amd64.deb`, which can either be installed standalone on Debian/Ubuntu (`sudo apt install ./readveylo-workspace_1.0.0_amd64.deb`) or automatically staged into the ReadVeylo OS live ISO chroot (`config/packages.chroot/`).
