# Soundcheck

![Soundcheck layout schematic](../layouts/soundcheck.svg)

Soundcheck gives the terminal the width of the window, with a workspace picker and tabs above it and a horizontal agent deck below. The graphite and plum palette keeps the terminal subdued and reserves the brightest colors for agent status.

## Install and switch

Open Herdr once to create its configuration folder. From the repository root, run:

```bash
./install.sh soundcheck --dry-run
./install.sh soundcheck
```

With the Herdr CLI on your path and the window open, the installer checks both mods and activates Soundcheck. You can also select **Settings → Look → soundcheck**. To remove this layout, run `./uninstall.sh soundcheck`.

## Using the layout

- Click the workspace name at the upper left to open the picker. The adjacent **+** creates a workspace.
- Select a tab from the upper strip. **Files** and **Changes** open the corresponding side panel when enabled in Herdr.
- Click an agent card in the bottom deck to focus its pane or peek at its terminal. Scroll the deck horizontally to reach more cards. The layers button at the top toggles the deck.
- When agents need input, the waiting count at the top opens the one that has waited longest.

| Card label | Herdr status | Card color |
|---|---|---|
| Working | `working` | Blue · `#A9C9FA` |
| Idle | `idle` | Gray · `#C3C1CA` |
| Needs input | `blocked` | Orange · `#FFBC82` |
| Finished | `done` | Green · `#ABDDB3` |

## Fonts and customization

The layout uses **MonaspiceXe Nerd Font Mono** at 15 px in the terminal. Regular, bold, italic, and bold italic ship inside the mod so Herdr can load them locally. On macOS, **Helvetica Neue Medium** labels the workspace, and **Avenir Next** labels tabs (13 px) and agent titles (15 px). On systems without those two families, title rendering depends on the fonts available to Herdr.

| File | What it controls |
|---|---|
| [layouts/soundcheck.json](../layouts/soundcheck.json) | Window structure, deck height, terminal font and size |
| [themes/soundcheck.json](../themes/soundcheck.json) | Terminal palette and agent status colors |
| [mods/soundcheck-cue/main.js](../mods/soundcheck-cue/main.js) | Workspace picker, waiting count and agent cards |
| [mods/soundcheck-tabs/main.js](../mods/soundcheck-tabs/main.js) | Tab labels and tab controls, based on Herdr’s shipped tabs mod v0.1.18 |
| [mods/soundcheck-cue/fonts/](../mods/soundcheck-cue/fonts/) | Bundled Nerd Fonts v3.4.0 MonaspiceXe faces and font license |
