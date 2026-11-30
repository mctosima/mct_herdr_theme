# Shared package inventory for install.sh and uninstall.sh.
case "$layout" in
  soundcheck)
    mods=(soundcheck-cue soundcheck-tabs)
    files=(themes/soundcheck.json layouts/soundcheck.svg)
    ;;
  mct-hacker)
    mods=(retro-spaces retro-agents hacker-brand hacker-sysmon hacker-status hacker-pane)
    files=(themes/mct-dusk.json layouts/mct-hacker.png backgrounds/matrix.gif)
    ;;
  mac-classic)
    mods=(mac-classic)
    files=(themes/mac-classic.json themes/mac-classic-night.json layouts/mac-classic.svg)
    ;;
  *)
    echo "Unknown layout '$layout'. Choose soundcheck, mct-hacker or mac-classic." >&2
    exit 2
    ;;
esac
for mod in "${mods[@]}"; do files+=("mods/$mod"); done
files+=("layouts/$layout.json")
