#!/usr/bin/env bash
set -euo pipefail

REPO_URL="https://github.com/terminal-recorder/terminal-recorder"
INSTALL_DIR="${HOME}/.terminal-recorder"
BINARY_PATH="${HOME}/.local/bin/tr"

mkdir -p "${INSTALL_DIR}" "$(dirname "${BINARY_PATH}")"

echo "Installing Terminal Recorder CLI into ${INSTALL_DIR}"
if [ ! -d "${INSTALL_DIR}/.git" ]; then
  git clone "${REPO_URL}" "${INSTALL_DIR}"
else
  git -C "${INSTALL_DIR}" pull --ff-only
fi

cargo install --path "${INSTALL_DIR}/cli" --root "${HOME}/.local"

echo "Installed. Add ${HOME}/.local/bin to your PATH if needed."
