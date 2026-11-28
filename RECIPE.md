# MCT Hacker

For the Soundcheck layout, see its [installation, controls and customization guide](docs/soundcheck.md).

A hacker skin for the Herdr app. The sidebar has a `root@herdr:~#` brand, collapsible SPACES and AGENTS
lists, agent filter buttons, pixel-art agent cards (skull, hood, terminal, lock, virus, chip) with blinking
parts, and a live SYSMON panel. Framed panes sit over a looping matrix-rain GIF, with tty-style headers,
and a shell-prompt status bar runs along the bottom.

![MCT Hacker](preview.png)

## What you see

- **Sidebar (left, 300 px, `chrome` background)**, top to bottom:
  - Brand bar, 46 px (`hacker-brand`): `root@herdr:~#` in the pixel font *PxPlus IBM VGA 8x16* at 14 px.
    `root` is `ansi2`, `herdr` is `accent`, and the rest is `dim`. An 8×14 `ansi2` block cursor blinks
    (opacity 0↔1, 1000 ms). Search and sidebar-toggle buttons sit on the right. On macOS the bar leaves
    80 px on the left for the traffic lights.
  - SPACES (`retro-spaces`, weight 1, min 38): header with a chevron, the dither icon, `SPACES` and a `+`
    button, then spaces grouped by machine.
  - AGENTS (`retro-agents`, weight 1.7, min 38): header with a chevron, `AGENTS`, `N BUSY` and the sort
    button. Under it, a filter strip of four equal buttons, 20 px tall, pixel font at 11 px:
    `ALL n`, `WORK n`, `IDLE n`, `NEED n`. Then the cards. Each card has a 60 px sprite (a 22×22 pixel
    SVG), a status tag, the space name and the agent's title. Cards use two moods:
    `#0f1a15`/`#1f3d2c` (green) and `#101826`/`#22384f` (navy).
  - SYSMON, 100 px (`hacker-sysmon`), top border: a `SYSMON ▪ LIVE` header; `CPU` and `MEM` bars of
    12 segments, 6×8 px each (`ansi2` under 60 %, `accent` under 85 %, `blocked` above); `UP` plus the
    local IP in `ansi6`; and one line of hex at `ansi2` + `55` alpha.
  - Footer, 69 px (shipped `workspace-chrome` with `footer: true`).
- **Work column**: the shipped `tabs` bar (42 px), the active tab's panes, and a status bar (28 px).
  - Pane frame: 1 px `border` border, 2 px `ansi4` focus border, radius 4, gap 8, framed even when alone.
    The frame background is `{ "image": "backgrounds/matrix.gif", "fit": "cover" }`, with root
    `terminal_opacity: 0.74`.
  - Pane header, 30 px (`hacker-pane`): `>_` then the program icon (left out for plain shells), then
    `[ name ] :: ~/folder`, with `tty:<address>` on the right. The brackets and `>_` are `ansi2` on the
    focused pane and `dim` elsewhere.
  - Status bar (`hacker-status`): `root@herdr:~/folder$` and a blinking cursor; the machine, branch and
    agent count; `[ SSH:SECURE ]` with a `▰▱` scan; the palette hint; `[ HH:MM ]` in `accent`.
- Theme: `{ "light": "mct-dusk", "dark": "ink" }`. Terminal font: `VictorMono NF` (falls back to
  JetBrains Mono).

## How it behaves

- Agent statuses: `working` shows the tag in `working` color, the sprite's glows blink every 650 ms,
  and a 2 px `#39ff6a66` scan line sweeps the sprite (top −2 → 60, 1300 ms). `blocked` gives a red card
  border, a `NEEDS YOU` tag and 380 ms blinks. `done` and `idle` blink slowly (2400 ms) at opacity
  0.35 → 1.
- Clicking a section header folds it. `layout.resize` sets that block to 40 px (SPACES) or 44 px
  (AGENTS) and stores the weight it had in shared `sidebar.<section>.open.weight`. Clicking again restores
  that weight. Open/closed lives in shared `sidebar.spaces.open` and `sidebar.agents.open`.
- A filter button sets shared `agents.filter` (`all`, `working`, `idle`, `need`). `need` matches
  `blocked` and `done`. The counts always describe the whole list. When the filter leaves nothing,
  the panel shows `> no <filter> agents_`.
- SYSMON runs one `sh -c` every 5 s: `sysctl hw.ncpu`, `ps -A -o %cpu`, `sysctl hw.memsize`, `vm_stat`
  (active + wired + compressed pages), `sysctl kern.boottime`, `ipconfig getifaddr en0/en1`.
- The status-bar clock checks every 10 s and redraws only when the minute changes. Every other animation
  is native (`.loop`, `.frames`).

## Built from

- Layout `layouts/mct-hacker.json`: a root row of `sidebar` (column: `brand`, `sidebar-lists` (column:
  `spaces`, `agents`), `sysmon`, `sidebar-footer`) and `work` (column: `tabs`, `work-body` (row: `main`
  tab block, hidden `panel` stack of `files` and `changes`), `status`).
- Mods: `hacker-brand`, `hacker-sysmon`, `hacker-status`, `hacker-pane`, and `retro-spaces` and
  `retro-agents` (clones of the shipped `spaces` and `agents`). Shipped mods used: `workspace-chrome`
  (footer and icons), `tabs`, `files`, `changes`. Sprites: `mods/retro-agents/sprites/*.svg`, made by
  `tools/hacker_sprites.py`. Glowing rects: `GLOWS` in `retro-agents/main.js`, in sprite pixels, scaled
  by 60/22.
- `herdr` calls used: `theme`, `layout`, `shared`/`setShared`, `run("layout.resize")`, `exec`, `spaces`,
  `agents`, `panes`, `keys`, `home`.

## Watch out

- `herdr-app check` renders with no agents. A render error that only happens with real agents leaves
  the panel frozen on its last good frame. `retro-agents` wraps `render` in a try/catch that prints
  the error on the panel instead.
- Fold sizes need `min` ≤ 38 on `spaces` and `agents`, or the layout clamps them.
- The rain GIF is 800×512 px with 32 frames (about 50 MB once decoded) and keeps the window redrawing.
  Remove the pane background on battery-sensitive setups.
- SYSMON is macOS-only; elsewhere its values stay `--`.

## Done when

- `herdr-app check` passes for all six mods, and `herdr-app status` shows no errors on `mct-hacker`.
- Clicking `SPACES` folds it to one line with a count, and AGENTS grows. Clicking again restores it.
- `NEED` lists exactly the blocked and done agents. The counts match `agents()`.
- A working agent's sprite shows the scan line, and the rain moves behind the panes.
