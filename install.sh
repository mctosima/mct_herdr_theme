#!/usr/bin/env bash
# mct_herdr_theme installer: copies the layout, mods, theme and background
# into your Herdr home, then switches the open window to the new layout.
#
#   ./install.sh            install (existing files are backed up first)
#   ./install.sh soundcheck  install Soundcheck
#   ./install.sh mac-classic install Mac Classic (Mac OS 8 style)
#   ./install.sh --dry-run  show what would be copied
#
# Herdr home: $HERDR_APP_HOME, else ~/.config/herdr-app.
set -euo pipefail

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEST="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
DRY=0
layout=mct-hacker
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY=1 ;;
    soundcheck|mct-hacker|mac-classic) layout=$arg ;;
    *) echo "Usage: $0 [mct-hacker|soundcheck|mac-classic] [--dry-run]" >&2; exit 2 ;;
  esac
done
source "$SRC/tools/package-files.sh"

G=$'\e[38;5;84m'; Y=$'\e[38;5;221m'; R=$'\e[38;5;203m'; D=$'\e[38;5;244m'; N=$'\e[0m'
say()  { printf '%s[+]%s %s\n' "$G" "$N" "$*"; }
warn() { printf '%s[!]%s %s\n' "$Y" "$N" "$*"; }
die()  { printf '%s[x]%s %s\n' "$R" "$N" "$*" >&2; exit 1; }

cat <<BANNER
${G}  ███╗   ███╗ ██████╗████████╗   ${N}${D}// herdr theme${N}
${G}  ████╗ ████║██╔════╝╚══██╔══╝   ${N}${D}// $layout${N}
${G}  ██╔████╔██║██║        ██║      ${N}
${G}  ██║╚██╔╝██║╚██████╗   ██║      ${N}${D}target:${N} $DEST
${G}  ╚═╝     ╚═╝ ╚═════╝   ╚═╝      ${N}

BANNER

[[ -d "$DEST" ]] || die "Herdr home not found at $DEST. Open the Herdr app once first (or set HERDR_APP_HOME)."

backup_root=""

# copy SRC_PATH DEST_PATH: back up what's there, then copy.
copy() {
  local from="$1" to="$2"
  if [[ -e "$to" ]]; then
    if diff -rq -x gpui-kit.d.ts -x jsconfig.json "$from" "$to" >/dev/null 2>&1; then
      printf '%s[=]%s %s %s(unchanged)%s\n' "$D" "$N" "${to#$DEST/}" "$D" "$N"; return
    fi
    if (( DRY )); then
      warn "would back up ${to#$DEST/}"
    else
      if [[ -z "$backup_root" ]]; then
        mkdir -p "$DEST/backups"
        backup_root=$(mktemp -d "$DEST/backups/$layout.XXXXXXXX")
      fi
      local backup="$backup_root/${to#$DEST/}"
      mkdir -p "$(dirname "$backup")"
      mv "$to" "$backup"
      warn "backed up ${to#$DEST/} → $backup"
    fi
  fi
  if (( DRY )); then say "would copy ${to#$DEST/}"; return; fi
  mkdir -p "$(dirname "$to")"
  cp -R "$from" "$to"
  say "copied ${to#$DEST/}"
}

for file in "${files[@]}"; do copy "$SRC/$file" "$DEST/$file"; done

(( DRY )) && { echo; say "dry run: nothing changed"; exit 0; }

echo
if command -v herdr-app >/dev/null 2>&1; then
  for m in "${mods[@]}"; do
    if herdr-app check "$DEST/mods/$m" >/dev/null 2>&1; then say "check $m"; else warn "check $m failed: run 'herdr-app check $DEST/mods/$m'"; fi
  done
  if herdr-app status >/dev/null 2>&1; then
    herdr-app do layout.switch --name "$layout" >/dev/null && say "switched the open window to ${G}$layout${N}"
  else
    warn "Herdr isn't open: start it, then pick '$layout' in Settings → Look (or ctrl-shift-l)."
  fi
else
  warn "herdr-app not on PATH: open Herdr and pick '$layout' in Settings → Look (or ctrl-shift-l)."
fi

echo
printf '%sroot@herdr:~#%s access granted. happy hacking.\n' "$G" "$N"
