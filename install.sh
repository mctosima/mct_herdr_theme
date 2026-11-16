#!/usr/bin/env bash
# mct_herdr_theme installer: copies the layout, mods, theme and background
# into your Herdr home, then switches the open window to the new layout.
#
#   ./install.sh            install (existing files are backed up first)
#   ./install.sh --dry-run  show what would be copied
#
# Herdr home: $HERDR_APP_HOME, else ~/.config/herdr-app.
set -euo pipefail

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEST="${HERDR_APP_HOME:-$HOME/.config/herdr-app}"
DRY=0
[[ "${1:-}" == "--dry-run" ]] && DRY=1

G=$'\e[38;5;84m'; Y=$'\e[38;5;221m'; R=$'\e[38;5;203m'; D=$'\e[38;5;244m'; N=$'\e[0m'
say()  { printf '%s[+]%s %s\n' "$G" "$N" "$*"; }
warn() { printf '%s[!]%s %s\n' "$Y" "$N" "$*"; }
die()  { printf '%s[x]%s %s\n' "$R" "$N" "$*" >&2; exit 1; }

cat <<BANNER
${G}  ███╗   ███╗ ██████╗████████╗   ${N}${D}// herdr theme${N}
${G}  ████╗ ████║██╔════╝╚══██╔══╝   ${N}${D}// hacker edition${N}
${G}  ██╔████╔██║██║        ██║      ${N}
${G}  ██║╚██╔╝██║╚██████╗   ██║      ${N}${D}target:${N} $DEST
${G}  ╚═╝     ╚═╝ ╚═════╝   ╚═╝      ${N}

BANNER

[[ -d "$DEST" ]] || die "Herdr home not found at $DEST. Open the Herdr app once first (or set HERDR_APP_HOME)."

MODS=(retro-spaces retro-agents hacker-brand hacker-sysmon hacker-status hacker-pane)
STAMP="$(date +%Y%m%d-%H%M%S)"

# copy SRC_PATH DEST_PATH: back up what's there, then copy.
copy() {
  local from="$1" to="$2"
  if [[ -e "$to" ]]; then
    if diff -rq -x gpui-kit.d.ts -x jsconfig.json "$from" "$to" >/dev/null 2>&1; then
      printf '%s[=]%s %s %s(unchanged)%s\n' "$D" "$N" "${to#$DEST/}" "$D" "$N"; return
    fi
    if (( DRY )); then warn "would back up ${to#$DEST/} → ${to#$DEST/}.bak-$STAMP"
    else mv "$to" "$to.bak-$STAMP"; warn "backed up ${to#$DEST/} → ${to#$DEST/}.bak-$STAMP"; fi
  fi
  if (( DRY )); then say "would copy ${to#$DEST/}"; return; fi
  mkdir -p "$(dirname "$to")"
  cp -R "$from" "$to"
  say "copied ${to#$DEST/}"
}

copy "$SRC/layouts/mct-hacker.json" "$DEST/layouts/mct-hacker.json"
copy "$SRC/layouts/mct-hacker.png"  "$DEST/layouts/mct-hacker.png"
copy "$SRC/themes/mct-dusk.json"    "$DEST/themes/mct-dusk.json"
copy "$SRC/backgrounds/matrix.gif"  "$DEST/backgrounds/matrix.gif"
for m in "${MODS[@]}"; do copy "$SRC/mods/$m" "$DEST/mods/$m"; done

(( DRY )) && { echo; say "dry run: nothing changed"; exit 0; }

# Backups must not sit in layouts/ under a name Herdr would load; mod backups
# are folders Herdr would load as mods, so park them outside mods/.
mkdir -p "$DEST/backups"
for b in "$DEST"/mods/*.bak-"$STAMP" "$DEST"/layouts/*.bak-"$STAMP" "$DEST"/themes/*.bak-"$STAMP"; do
  [[ -e "$b" ]] && mv "$b" "$DEST/backups/" && warn "moved $(basename "$b") to backups/"
done

echo
if command -v herdr-app >/dev/null 2>&1; then
  for m in "${MODS[@]}"; do
    if herdr-app check "$DEST/mods/$m" >/dev/null 2>&1; then say "check $m"; else warn "check $m failed: run 'herdr-app check $DEST/mods/$m'"; fi
  done
  if herdr-app status >/dev/null 2>&1; then
    herdr-app do layout.switch '{"name":"mct-hacker"}' >/dev/null && say "switched the open window to ${G}mct-hacker${N}"
  else
    warn "Herdr isn't open: start it, then pick 'mct-hacker' in Settings → Look (or ctrl-shift-l)."
  fi
else
  warn "herdr-app not on PATH: open Herdr and pick 'mct-hacker' in Settings → Look (or ctrl-shift-l)."
fi

echo
printf '%sroot@herdr:~#%s access granted. happy hacking.\n' "$G" "$N"
