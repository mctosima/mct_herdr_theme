# mac-classic

A Mac OS 8 style layout for Herdr in one mod with roles (`main.js`): `menubar`, `menu`, `window` (pane title bars), `desktop`, `strip` (Control Strip and pop-up tabs) and `dialog` (prompts, alerts, About, Appearance, Trash, Get Info, the welcome screen). `kit.js` draws the Platinum pieces in whole "Mac pixels" at any zoom.

Menu items travel to the menu overlay as plain data, so code a menu runs is registered with `action(name, fn)` in `kit.js` and called as `{ mac: name }`.

Fonts: `fonts/ChicagoFLF.ttf` (public domain, see `fonts/LICENSE-ChicagoFLF.txt`). Geneva and Monaco come with macOS. Icons, patterns and sounds come from `tools/mac_classic_art.py`.
