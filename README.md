<div align="center">

<img src="docs/banner.png" alt="MCT//HERDR: hacker theme for the Herdr app" width="100%">

<br>

[![Herdr](https://img.shields.io/badge/for-Herdr%20app-39ff6a?style=for-the-badge&labelColor=0b0e13)](https://herdr.dev)
[![Layout](https://img.shields.io/badge/layout-mct--hacker-39ff6a?style=for-the-badge&labelColor=0b0e13)](layouts/mct-hacker.json)
[![Mods](https://img.shields.io/badge/mods-8-5ccfe6?style=for-the-badge&labelColor=0b0e13)](mods)
[![macOS](https://img.shields.io/badge/tested%20on-macOS-f0c05a?style=for-the-badge&labelColor=0b0e13&logo=apple&logoColor=f0c05a)](#requirements)
[![License](https://img.shields.io/badge/license-Apache--2.0-ff4d5e?style=for-the-badge&labelColor=0b0e13)](LICENSE)

**Three layouts for Herdr, the desktop app for terminals and coding agents.**

<sub>`root@herdr:~#` · live SYSMON · animated agent sprites · collapsible sidebar · agent filters</sub>

</div>

---

## Choose a layout

| Layout | Workspace | Install from this repository |
|---|---|---|
| **[Soundcheck](docs/soundcheck.md)** | Full-width terminal, tabs above and a status-colored agent deck below | `./install.sh soundcheck` |
| **[MCT Hacker](RECIPE.md)** | Matrix rain, pixel sprites and a live system monitor in the sidebar | `./install.sh` |
| **[Mac Classic](docs/mac-classic.md)** | Mac OS 8 Platinum: menu bar, striped windows, folders and Trash on the desktop, pop-up tabs | `./install.sh mac-classic` |

![Soundcheck layout preview](layouts/soundcheck.svg)

## MCT Hacker

<div align="center">
  <img src="docs/demo.gif" alt="mct-hacker layout in action" width="100%">
  <br>
  <sub><i>Matrix rain behind the terminals, scan lines over working agents, blinking cursors everywhere.</i></sub>
</div>

## ▌ Contents

- [What you get](#-what-you-get)
- [Install](#-install)
- [Tweak it](#-tweak-it)
- [Uninstall](#-uninstall)
- [What's inside](#-whats-inside)
- [Credits & license](#-credits--license)

## ▌ What you get

<table>
<tr>
<td width="36%" valign="top">
<img src="docs/sidebar.gif" alt="Sidebar close-up" width="100%">
</td>
<td valign="top">

### `>_` Sidebar

| | |
|---|---|
| **Root prompt brand** | `root@herdr:~#` with a blinking block cursor replaces the title. |
| **Collapsible sections** | Click `SPACES` or `AGENTS` to fold it to one line. The other section takes the room, and the fold survives restarts. |
| **Agent filters** | `ALL` · `WORK` · `IDLE` · `NEED`, with live counts. `NEED` shows agents that are blocked on you or finished while you weren't looking. |
| **Pixel agent cards** | Every agent gets its own hacker sprite. Its glowing parts blink slowly when idle, fast when working and urgently when the agent needs you. A green scan line sweeps the sprite while it works. |
| **SYSMON** | Segmented CPU and MEM bars, uptime, local IP and a scrolling hex stream, refreshed every 5 s. |

</td>
</tr>
</table>

### `>_` Work area

- **Matrix rain** loops behind every pane. The terminal background is slightly see-through (`terminal_opacity: 0.74`), so text stays sharp.
- **TTY pane headers**: `>_ [ Claude Code ] :: ~/project … tty:t7`. The brackets light up green on the focused pane. The status shows as a braille spinner `⣾⣽⣻`, `[OK]` or `!! NEEDS YOU`.
- **Shell-prompt status bar**: `root@herdr:~/project$ ▊` · machine · branch · agents · `[ SSH:SECURE ] ▰▰▱▱` · `[ 21:05 ]`.

### `>_` The crew

<div align="center">
  <img src="docs/sprites.png" alt="Skull, hood, terminal, lock, virus and chip sprites" width="100%">
</div>

<div align="center">
  <img src="docs/screenshot.png" alt="Full window screenshot" width="100%">
</div>

## ▌ Install

### Requirements

- **[Herdr app](https://herdr.dev)**, opened at least once (that creates `~/.config/herdr-app`).
- **macOS** for the SYSMON numbers (`sysctl`, `vm_stat`, `ipconfig`). Everything else is plain Herdr and should work wherever Herdr runs; on other systems SYSMON just shows `--`.
- *Optional:* [Victor Mono Nerd Font](https://www.nerdfonts.com/font-downloads) (`VictorMono NF`) for the terminal font in the screenshots. Without it, Herdr falls back to JetBrains Mono.

### Quick install

```bash
git clone https://github.com/mctosima/mct_herdr_theme.git
cd mct_herdr_theme
./install.sh
```

The commands above install MCT Hacker. To install Soundcheck, run `./install.sh soundcheck`; for Mac Classic, `./install.sh mac-classic`. All layouts can be installed together.

For the default MCT Hacker install, the script does the following:

1. Copies the layout, the six mods, the theme and the matrix background into `~/.config/herdr-app` (or `$HERDR_APP_HOME`).
2. **Backs up** any file it would replace into `~/.config/herdr-app/backups/`. Files that are already identical are skipped.
3. Runs `herdr-app check` on every mod.
4. Switches the open Herdr window to the **`mct-hacker`** layout.

Want to look first? Run `./install.sh --dry-run`.

### Manual install

<details>
<summary>Copy the files yourself</summary>

```bash
H=~/.config/herdr-app
cp layouts/mct-hacker.json layouts/mct-hacker.png "$H/layouts/"
cp themes/mct-dusk.json "$H/themes/"
mkdir -p "$H/backgrounds" && cp backgrounds/matrix.gif "$H/backgrounds/"
cp -R mods/retro-spaces mods/retro-agents mods/hacker-* "$H/mods/"
herdr-app do layout.switch '{"name":"mct-hacker"}'
```

Or open Herdr, then go to **Settings → Look** and pick **mct-hacker**. You can also cycle layouts with `ctrl-shift-l`.

</details>

### Ask your agent

<details>
<summary>Let Claude Code (or any agent running inside Herdr) install it</summary>

> Install the Herdr layout from https://github.com/mctosima/mct_herdr_theme.
> Read RECIPE.md and every file first, then follow the "Layouts and mods
> other people made" steps in ~/.config/herdr-app/AGENTS.md.

The SYSMON mod runs a few read-only shell commands (`sysctl`, `ps`, `vm_stat`, `ipconfig`). No mod in this repo reaches the network.

</details>

> [!TIP]
> Something look off? `herdr-app status` lists errors from layouts and mods. `ctrl-alt-shift-escape` always drops you back to Herdr's default layout.

## ▌ Tweak it

| Want | Change |
|---|---|
| Rain more or less visible | `terminal_opacity` in `layouts/mct-hacker.json`. Lower (e.g. `0.65`) shows more rain; higher (`0.85`) shows less. |
| No rain at all | Delete `"background"` under `pane` and `"terminal_opacity"` in the layout. |
| Different rain (color, speed, density) | Edit `GREEN`, `MS` and `TRAIL` in [`backgrounds/matrix_gif.py`](backgrounds/matrix_gif.py), then run `python3 backgrounds/matrix_gif.py ~/.config/herdr-app/backgrounds/matrix.gif` (needs Pillow and macOS's Menlo font). |
| Redraw the sprites | Edit the pixel art in [`tools/hacker_sprites.py`](tools/hacker_sprites.py), then run `python3 tools/hacker_sprites.py`. Blinking parts are set in `GLOWS` in `mods/retro-agents/main.js`. |
| Another prompt name | Change `root` / `herdr` in `mods/hacker-brand/main.js` and `mods/hacker-status/main.js`. |
| Bigger or smaller SYSMON | `"size": { "px": 100 }` on the `sysmon` block in the layout, or delete that block. |
| Light/dark themes | `"theme": { "light": "mct-dusk", "dark": "ink" }` at the top of the layout. |

Mods hot-reload: save a file and the window updates within a second.

## ▌ Uninstall

```bash
./uninstall.sh
```

Use `./uninstall.sh soundcheck` or `./uninstall.sh mac-classic` to remove those layouts. Each command removes the selected layout’s package files and switches to `main` if that layout is active and the CLI is available. Backups stay in `~/.config/herdr-app/backups/`.

## ▌ What's inside

<details>
<summary><code>tree</code></summary>

```text
mct_herdr_theme/
├── layouts/
│   ├── soundcheck.json · soundcheck.svg
│   ├── mct-hacker.json      # the window: sidebar, tabs, framed panes, status bar
│   └── mct-hacker.png       # preview for Settings → Look
├── mods/
│   ├── soundcheck-cue/      # workspace picker, agent deck and terminal fonts
│   ├── soundcheck-tabs/     # upper tab strip
│   ├── hacker-brand/        # root@herdr:~# brand bar
│   ├── hacker-sysmon/       # CPU / MEM / uptime / IP / hex stream
│   ├── hacker-status/       # shell-prompt status bar + clock
│   ├── hacker-pane/         # >_ [ name ] :: folder   pane headers
│   ├── retro-spaces/        # collapsible SPACES list
│   └── retro-agents/        # collapsible AGENTS list, filters, pixel sprites
├── themes/soundcheck.json   # Soundcheck palette and status colors
├── themes/mct-dusk.json     # light-appearance theme
├── backgrounds/
│   ├── matrix.gif           # looping rain behind the panes
│   └── matrix_gif.py        # its generator
├── tools/hacker_sprites.py  # sprite generator
├── install.sh · uninstall.sh
└── RECIPE.md                # build brief, in the herdr.dev recipe format
```

</details>

## ▌ Credits & license

- Built on **[Herdr](https://herdr.dev)**. `retro-agents`, `retro-spaces` and `hacker-pane` start from Herdr's shipped `agents`, `spaces` and `pane` mods (Apache-2.0); see [NOTICE](NOTICE).
- The pixel font *PxPlus IBM VGA 8x16* ships with Herdr and isn't included here.
- Sprites and the matrix rain are generated by the scripts in this repo.

- Mac Classic's menu font is *ChicagoFLF* by Robin Casady, public domain ([statement](mods/mac-classic/fonts/LICENSE-ChicagoFLF.txt)). Its icons, patterns and sounds are original, generated by `tools/mac_classic_art.py`.

Theme code is released under the [Apache License 2.0](LICENSE). Soundcheck’s bundled MonaspiceXe font files include their [font license](mods/soundcheck-cue/fonts/OFL.txt).

<div align="center">
<br>
<code>root@herdr:~# exit</code>
<br><sub>made with ▓▓▓ and too much green</sub>
</div>
