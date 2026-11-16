#!/usr/bin/env bash
# Removes everything install.sh copied and switches back to Herdr's `main` layout.
# Backups made by install.sh stay in <herdr home>/backups/.
set -euo pipefail

DEST="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
[[ -d "$DEST" ]] || { echo "Herdr home not found at $DEST" >&2; exit 1; }

if command -v herdr-app >/dev/null 2>&1 && herdr-app status 2>/dev/null | grep -q '"layout": "mct-hacker"'; then
  herdr-app do layout.switch '{"name":"main"}' >/dev/null && echo "[+] switched back to main"
fi

for p in layouts/mct-hacker.json layouts/mct-hacker.png themes/mct-dusk.json backgrounds/matrix.gif \
         mods/retro-spaces mods/retro-agents mods/hacker-brand mods/hacker-sysmon mods/hacker-status mods/hacker-pane; do
  if [[ -e "$DEST/$p" ]]; then rm -rf "${DEST:?}/$p"; echo "[-] removed $p"; fi
done
echo "[+] done. Backups (if any) are in $DEST/backups/"
