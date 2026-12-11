#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
APP_DIR="${ROOT_DIR}/apps/readveylo-workspace"
OUT_PKG_DIR="${ROOT_DIR}/build/packages"

if [[ ! -d "${APP_DIR}" ]]; then
  echo "ERROR: ReadVeylo Workspace source directory missing at ${APP_DIR}"
  exit 1
fi

for cmd in node npm dpkg-deb; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "ERROR: Required build tool missing: $cmd"
    exit 1
  fi
done

echo "[Workspace .deb] Installing Node dependencies and building frontend..."
cd "${APP_DIR}"
npm ci --no-audit --no-fund
npm run typecheck
npm run build

echo "[Workspace .deb] Packaging Debian amd64 .deb via electron-builder..."
rm -rf dist-electron
npx --no-install electron-builder --config electron-builder.json --linux deb --x64 --publish never

mkdir -p "${OUT_PKG_DIR}"
rm -f "${OUT_PKG_DIR}"/readveylo-workspace_*.deb
DEB_FOUND=$(find "${APP_DIR}/dist-electron" -maxdepth 2 -name "*.deb" | head -n 1 || true)
if [[ -z "${DEB_FOUND}" || ! -f "${DEB_FOUND}" ]]; then
  echo "ERROR: electron-builder did not produce a .deb artifact in ${APP_DIR}/dist-electron"
  exit 1
fi

DEST_DEB="${OUT_PKG_DIR}/readveylo-workspace_1.0.0_amd64.deb"
cp -f "${DEB_FOUND}" "${DEST_DEB}"
sha256sum "${DEST_DEB}" > "${DEST_DEB}.sha256"

echo "=== ReadVeylo Workspace .deb Ready ==="
echo "Package: ${DEST_DEB}"
dpkg-deb --info "${DEST_DEB}"
