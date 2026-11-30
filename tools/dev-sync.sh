#!/usr/bin/env bash
# Copies the Mac Classic layout, themes and mod into the Herdr home (hot reload) and checks the mod.
set -euo pipefail
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
H="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
rsync -a --delete --exclude jsconfig.json --exclude gpui-kit.d.ts "$SRC/mods/mac-classic/" "$H/mods/mac-classic/"
cp "$SRC/themes/mac-classic.json" "$SRC/themes/mac-classic-night.json" "$H/themes/"
cp "$SRC/layouts/mac-classic.svg" "$H/layouts/"
herdr-app check "$H/mods/mac-classic"
