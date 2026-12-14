#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
OUT_PKG_DIR="${ROOT_DIR}/build/packages"
WORKSPACE_REPO_URL="${WORKSPACE_REPO_URL:-https://github.com/mayanknegi-debug/readveylo-workspace.git}"
WORKSPACE_REF="${WORKSPACE_REF:-main}"
DEFAULT_CLONE_DIR="${ROOT_DIR}/build/workspace-src"

# Resolve ReadVeylo Workspace source checkout in priority order:
# 1. Explicit WORKSPACE_SRC_DIR override
# 2. CI / pre-staged checkout under build/workspace-src
# 3. Sibling readveylo-workspace directory alongside this repo
# 4. Shallow clone from https://github.com/mayanknegi-debug/readveylo-workspace.git
APP_DIR=""
if [[ -n "${WORKSPACE_SRC_DIR:-}" && -d "${WORKSPACE_SRC_DIR}" ]]; then
  APP_DIR="${WORKSPACE_SRC_DIR}"
elif [[ -f "${DEFAULT_CLONE_DIR}/package.json" ]]; then
  APP_DIR="${DEFAULT_CLONE_DIR}"
elif [[ -f "${ROOT_DIR}/../readveylo-workspace/package.json" ]]; then
  APP_DIR="${ROOT_DIR}/../readveylo-workspace"
else
  if ! command -v git >/dev/null 2>&1; then
    echo "ERROR: Workspace source not staged at ${DEFAULT_CLONE_DIR} and 'git' is missing to clone ${WORKSPACE_REPO_URL}."
    exit 1
  fi
  echo "[Workspace .deb] Cloning ReadVeylo Workspace (${WORKSPACE_REF}) from ${WORKSPACE_REPO_URL}..."
  rm -rf "${DEFAULT_CLONE_DIR}"
  mkdir -p "$(dirname "${DEFAULT_CLONE_DIR}")"
  git clone --depth 1 --branch "${WORKSPACE_REF}" "${WORKSPACE_REPO_URL}" "${DEFAULT_CLONE_DIR}"
  APP_DIR="${DEFAULT_CLONE_DIR}"
fi

for cmd in node npm dpkg-deb; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "ERROR: Required build tool missing: $cmd"
    exit 1
  fi
done

echo "[Workspace .deb] Using source directory: ${APP_DIR}"
if command -v git >/dev/null 2>&1 && git -C "${APP_DIR}" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "[Workspace .deb] Source commit: $(git -C "${APP_DIR}" rev-parse HEAD)"
fi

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
