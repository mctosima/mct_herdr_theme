# Mac Classic

![Mac Classic layout schematic](../layouts/mac-classic.svg)

A Mac OS 8 style desktop for Herdr. A Platinum menu bar runs along the top, each pane is a window with a striped title bar, spaces sit as folders down the right edge with the Trash at the bottom, and the shown space's tabs line the bottom edge as pop-up window tabs next to a Control Strip. Every picture is original pixel art; the menu font is the public-domain ChicagoFLF, and terminals use Monaco.

## Install and switch

```bash
./install.sh mac-classic --dry-run
./install.sh mac-classic
```

Or pick **Settings → Look → mac-classic**. `ctrl-shift-l` cycles layouts; **Special ▸ Shut Down** goes back to Herdr's `main` layout. Remove it with `./uninstall.sh mac-classic`.

## What's where

| Place | What it does |
|---|---|
| Sheep menu (top left) | About This Herdr, Control Panels (Appearance, Herdr Settings, Machines, Alerts), Layouts, Launcher (start any installed agent), Recent Spaces, Command Palette |
| File · Edit · View · Special · Help | Tabs and spaces, copy/paste/find in the terminal, splits and zoom, Clean Up (put the other tabs away), Empty Trash, Sleep, Restart (replays the welcome screen), Shut Down |
| Right side of the menu bar | Every agent with a status badge (watch: working, red !: needs you, green ✓: done); the clock (click for the date); the application menu (focused program, Hide, every tab of the space) |
| Pane title bar | Close box (quits the pane), zoom box, collapse box (puts the tab away); double-click the title to collapse; right-click for split, rename and close |
| Desktop icons | Herdr HD opens About; each space is a folder (one click opens it, right-click for Get Info, Rename, Close); the Trash fills while tabs are put away |
| Bottom edge | Control Strip: sound on/off, size (Small, Medium, Large), Paper/Night terminals, Appearance. Then the pop-up tabs: click to show, click the shown tab to put it away, `+` for a new tab |

Menus show the shortcuts your `keys.json` binds. Bind `mac-classic.menu` (and `menu_file`, `menu_edit`, `menu_view`, `menu_special`, `menu_help`, `menu_app`) in a `layout:mac-classic` section to open a menu from the keyboard; arrows and Return work inside it.

## Appearance

**Sheep ▸ Control Panels ▸ Appearance…** picks the desktop pattern (Violet Weave, Classic Gray, Teal Thread, Platinum Brick, Dusk Stars), Paper (white, as on a real Mac) or Night (black) terminals, the size, and whether the startup chime plays. Size changes stay on whole pixels at Herdr's zoom.

## Files

| File | What it controls |
|---|---|
| [layouts/mac-classic.json](../layouts/mac-classic.json) | Window structure, terminal font, pane frames |
| [themes/mac-classic.json](../themes/mac-classic.json), [mac-classic-night.json](../themes/mac-classic-night.json) | Paper and Night terminal palettes |
| [mods/mac-classic/](../mods/mac-classic/) | Every role: `menubar`, `menu`, `window`, `desktop`, `strip`, `dialog`; `kit.js` draws the Platinum pieces |
| [tools/mac_classic_art.py](../tools/mac_classic_art.py) | Regenerates the icons, desktop patterns and sounds (needs ImageMagick and FFmpeg) |

The About box reads memory with `sysctl` and `vm_stat` (macOS only; elsewhere it's left out). Nothing in the mod reaches the network.
