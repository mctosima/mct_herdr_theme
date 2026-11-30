#!/usr/bin/env bash
# Removes everything install.sh copied and switches back to Herdr's `main` layout.
# Backups made by install.sh stay in <herdr home>/backups/.
set -euo pipefail

[[ $# -le 1 ]] || { echo "Usage: $0 [mct-hacker|soundcheck|mac-classic]" >&2; exit 2; }
layout=${1:-mct-hacker}
source "$(dirname "${BASH_SOURCE[0]}")/tools/package-files.sh"

DEST="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
[[ -d "$DEST" ]] || { echo "Herdr home not found at $DEST" >&2; exit 1; }

if command -v herdr-app >/dev/null 2>&1 && herdr-app status 2>/dev/null | grep -Fq "\"layout\": \"$layout\""; then
  herdr-app do layout.switch '{"name":"main"}' >/dev/null && echo "[+] switched back to main"
fi

for p in "${files[@]}"; do
  if [[ -e "$DEST/$p" ]]; then rm -rf "${DEST:?}/$p"; echo "[-] removed $p"; fi
done
echo "[+] done. Backups (if any) are in $DEST/backups/"
