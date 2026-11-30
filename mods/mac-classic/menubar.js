// The menu bar: the sheep menu (the Apple menu's place), File, Edit, View,
// Special, Help; on the right the agents at work, the clock and the
// application menu (the focused program, and every tab to switch to). It also
// owns the layout's key commands ("mac-classic.<command>") and the boot.

import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { spaces, panes, agents, run, shared, setShared, nextCommand, exec, layouts, settings, knownAgents, pickFolder, focused, checking, layout } from "herdr";
import {
  C, LAYOUT, unit, root, own, icon, programIcon, programItem, withBadge, openMenu, openDialog, keyHint, fitLayout, isMac, sfx, folderName, scale, action,
} from "./kit.js";

function clock(d) {
  let h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, "0");
  const pm = h >= 12;
  h = h % 12 || 12;
  return `${h}:${m} ${pm ? "PM" : "AM"}`;
}

function longDate(d) {
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}

/** Seconds since the Herdr app started (exec's parent), or null. */
async function appAge() {
  try {
    const r = await exec("sh", ["-c", 'ps -o etime= -p "$PPID"']);
    const m = r.stdout.trim().match(/^(?:(\d+)-)?(?:(\d+):)?(\d+):(\d+)$/);
    if (!m) return null;
    const [, d, h, mi, s] = m.map((x) => Number(x) || 0);
    return ((d * 24 + h) * 60 + mi) * 60 + s;
  } catch {
    return null;
  }
}

export function activeSpace() {
  return spaces().find((s) => s.active);
}

/** The agents people can start here (from programs.json), saved by the menu bar. */
export function launchable() {
  return (shared("mac.launch") ?? []).filter((a) => a && a.installed && Array.isArray(a.run));
}

export function agentStartItems() {
  const list = launchable().map((a) => ({
    label: a.name,
    img: a.icon && !a.tint ? a.icon : undefined,
    icon: a.icon && !a.tint ? undefined : "terminal",
    act: { run: ["tab.new", { name: a.name, argv: a.run }] },
  }));
  return [{ label: "Terminal", icon: "terminal", act: { run: ["tab.new", {}] } }, ...(list.length ? [{ sep: true }, ...list] : [])];
}

export function newSpaceDialog() {
  return { kind: "prompt", title: "New Space", text: "Name the new space (it works like a folder):", icon: "folder", value: "untitled space", command: { name: "space.new", args: {} } };
}

export function renameTabDialog(t) {
  return { kind: "prompt", title: "Rename Tab", text: "Type a new name for this tab:", icon: "terminal", value: t.name, command: { name: "tab.rename", args: { id: t.id } } };
}

export function renameSpaceDialog(s) {
  return { kind: "prompt", title: "Rename Space", text: "Type a new name for this space:", icon: "folder", value: s.name, command: { name: "space.rename", args: { id: s.id } } };
}

export function closeSpaceAsk(s) {
  return {
    kind: "confirm",
    icon: "caution",
    text: `Close the space “${s.name}” and all ${s.tabs.length} of its tabs?\n\nEvery program running in it will be quit.`,
    buttons: [
      { label: "Cancel", default: true },
      { label: "Close Space", act: { run: ["space.close", { id: s.id, confirmed: true }] } },
    ],
  };
}

export function closeTabAsk(t) {
  return {
    kind: "confirm",
    icon: "caution",
    text: `Close the tab “${t.name}”?\n\nThe programs in it will be quit.`,
    buttons: [
      { label: "Cancel", default: true },
      { label: "Close", act: { run: ["tab.close", { id: t.id, confirmed: true }] } },
    ],
  };
}

export function openFolderSpace() {
  pickFolder({ prompt: "Open" })
    .then((dir) => {
      if (dir) run("space.new", { name: folderName(dir), folder: dir });
    })
    .catch(() => {});
}

// The welcome screen when Herdr starts with this layout, else at most every
// half hour; just the chime on a quick switch back.
export function boot(force = false) {
  const now = Date.now();
  const last = force ? 0 : Number(shared("mac.boot")) || 0;
  const seen = Number(shared("mac.init")) || 0;
  setShared("mac.init", now);
  if (now - last > 30 * 60 * 1000) {
    setShared("mac.boot", now);
    openDialog("boot", {});
  } else if (now - seen > 20 * 1000) sfx("startup");
}

action("open_folder", () => openFolderSpace());
action("boot", () => boot(true));
action("clean_up", () => {
  const s = activeSpace();
  for (const t of s?.tabs ?? []) if (!t.active && !t.settled) run("tab.settle", { id: t.id });
});

export default class MenuBar {
  init(_p, cx) {
    this.now = new Date();
    this.showDate = false;
    this.zoom = null;
    this.scale = null;
    this.bounds = {};
    const tick = (cx) => {
      this.now = new Date();
      cx.notify();
    };
    cx.timer.after(60000 - (Date.now() % 60000) + 50, (cx) => {
      tick(cx);
      cx.timer.every(60000, tick);
    });
    if (shared("mac.menu.owner")) setShared("mac.menu.owner", null);
    cx.spawn(async (cx) => {
      for (;;) {
        const c = await nextCommand();
        try {
          this.command(c);
        } catch (e) {
          console.log(`mac-classic menubar: ${c} failed: ${e}`);
        }
        cx.notify();
      }
    });
    if (checking()) return;
    cx.spawn(async (cx) => {
      try {
        const list = await knownAgents();
        setShared(
          "mac.launch",
          list.filter((a) => a.agent !== false).map((a) => ({ name: a.name, icon: a.icon, tint: a.tint, run: a.run, installed: a.installed })),
        );
      } catch {}
      cx.notify();
    });
    cx.spawn(async () => {
      const age = await appAge();
      this.boot(age !== null && age < 45);
    });
  }

  boot(force = false) {
    boot(force);
  }

  command(c) {
    const s = activeSpace();
    const tab = s?.tabs.find((t) => t.active);
    switch (c) {
      case "about":
        return openDialog("about", {});
      case "appearance":
        return openDialog("appearance", {});
      case "boot":
        return this.boot(true);
      case "trash":
        return openDialog("trash", {});
      case "new_space":
        return openDialog("prompt", newSpaceDialog());
      case "rename_tab":
        if (tab) openDialog("prompt", renameTabDialog(tab));
        return;
      case "rename_space":
        if (s) openDialog("prompt", renameSpaceDialog(s));
        return;
      case "close_space":
        if (s) openDialog("confirm", closeSpaceAsk(s));
        return;
      case "menu":
      case "menu_file":
      case "menu_edit":
      case "menu_view":
      case "menu_special":
      case "menu_help":
      case "menu_app": {
        // Opens a menu from the keyboard (ctrl-F2 on a Mac); arrows move along it.
        const key = c === "menu" ? "sheep" : c.slice(5);
        this.closeOpen();
        return this.open(key);
      }
      case "small":
        return setShared("mac.scale", 1);
      case "medium":
        return setShared("mac.scale", 1.5);
      case "large":
        return setShared("mac.scale", 2);
    }
  }

  // ---- the menus

  sheepItems() {
    const layoutItems = layouts().map((name) => ({
      label: name === LAYOUT ? "Mac Classic" : name === "win98" ? "Herdr 98" : name,
      checked: name === LAYOUT,
      act: { run: ["layout.switch", { name }] },
    }));
    const spaceItems = spaces().map((p) => ({
      label: p.name,
      icon: p.machine ? "netfolder" : "folder",
      checked: p.active,
      act: { run: ["space.select", { id: p.id }] },
    }));
    return [
      { label: "About This Herdr…", act: { dialog: { kind: "about" } } },
      { sep: true },
      {
        label: "Control Panels",
        icon: "folder",
        sub: [
          { label: "Appearance…", icon: "monitor", act: { dialog: { kind: "appearance" } } },
          { label: "Herdr Settings…", icon: "disk", shortcut: keyHint("app.settings"), act: { run: ["app.settings", {}] } },
          { label: "Machines…", icon: "netfolder", act: { run: ["app.settings", { section: "machines" }] } },
          { label: "Alerts…", icon: "speaker", act: { run: ["app.settings", { section: "alerts" }] } },
        ],
      },
      { label: "Layouts", icon: "folder", sub: layoutItems },
      { label: "Launcher", icon: "folder", sub: agentStartItems() },
      { label: "Recent Spaces", icon: "folder", sub: spaceItems.length ? spaceItems : [{ label: "(none)", disabled: true }] },
      { sep: true },
      { label: "Chooser…", icon: "netfolder", act: { run: ["app.settings", { section: "machines" }] } },
      { label: "Command Palette…", icon: "terminal", shortcut: keyHint("app.palette"), act: { run: ["app.palette", {}] } },
      { label: "Find Space…", icon: "folder", shortcut: keyHint("mod.open:picker"), act: { run: ["mod.open", { name: "picker" }] } },
    ];
  }

  fileItems() {
    const s = activeSpace();
    const tab = s?.tabs.find((t) => t.active);
    return [
      { label: "New Tab", shortcut: keyHint("tab.new"), act: { run: ["tab.new", {}] } },
      { label: "New Space…", shortcut: keyHint("space.new"), act: { dialog: newSpaceDialog() } },
      { label: "New Agent", sub: agentStartItems() },
      { label: "Open Folder…", act: { mac: "open_folder" } },
      { sep: true },
      { label: "Rename Tab…", disabled: !tab, shortcut: keyHint("tab.rename"), act: tab ? { dialog: renameTabDialog(tab) } : null },
      { label: "Rename Space…", disabled: !s, shortcut: keyHint("space.rename"), act: s ? { dialog: renameSpaceDialog(s) } : null },
      { label: "Get Info", disabled: !s, act: { dialog: { kind: "info", space: s?.id } } },
      { sep: true },
      { label: "Put Away Tab", disabled: !tab, act: tab ? { run: ["tab.settle", { id: tab.id }] } : null },
      { label: "Close Tab", disabled: !tab, shortcut: keyHint("tab.close"), act: tab ? { dialog: closeTabAsk(tab) } : null },
      { label: "Close Space…", disabled: !s, act: s ? { dialog: closeSpaceAsk(s) } : null },
      { sep: true },
      { label: "Quit", shortcut: keyHint("app.quit"), act: { run: ["app.quit", {}] }, disabled: !isMac() },
    ];
  }

  editItems() {
    const f = focused();
    const sel = Boolean(f?.selection);
    return [
      { label: "Undo", disabled: true, shortcut: "⌘Z" },
      { sep: true },
      { label: "Cut", disabled: true, shortcut: "⌘X" },
      { label: "Copy", disabled: !sel, shortcut: keyHint("terminal.copy"), act: { run: ["terminal.copy", {}] } },
      { label: "Paste", shortcut: keyHint("terminal.paste"), act: { run: ["terminal.paste", {}] } },
      { label: "Clear", disabled: !sel, act: { run: ["terminal.clear_selection", {}] } },
      { label: "Select All", shortcut: keyHint("terminal.select_all"), act: { run: ["terminal.select_all", {}] } },
      { sep: true },
      { label: "Find…", shortcut: keyHint("terminal.search"), act: { run: ["terminal.search", {}] } },
      { sep: true },
      { label: "Scroll to Top", act: { run: ["terminal.scroll", { to: "top" }] } },
      { label: "Scroll to Bottom", act: { run: ["terminal.scroll", { to: "bottom" }] } },
    ];
  }

  viewItems() {
    const desktopShown = !hidden("desktop");
    const stripShown = !hidden("strip");
    const k = scale();
    return [
      { label: "Split Right", shortcut: keyHint("pane.split:right"), act: { run: ["pane.split", { direction: "right" }] } },
      { label: "Split Down", shortcut: keyHint("pane.split:down"), act: { run: ["pane.split", { direction: "down" }] } },
      { label: "Zoom Window", shortcut: keyHint("pane.zoom"), act: { run: ["pane.zoom", {}] } },
      { sep: true },
      { label: "Next Tab", shortcut: keyHint("tab.next"), act: { run: ["tab.next", {}] } },
      { label: "Previous Tab", shortcut: keyHint("tab.prev"), act: { run: ["tab.prev", {}] } },
      { label: "Next Space", shortcut: keyHint("space.next"), act: { run: ["space.next", {}] } },
      { label: "Previous Space", shortcut: keyHint("space.prev"), act: { run: ["space.prev", {}] } },
      { sep: true },
      { label: "Desktop Icons", checked: desktopShown, act: { run: ["layout.toggle", { id: "desktop" }] } },
      { label: "Pop-up Tabs", checked: stripShown, act: { run: ["layout.toggle", { id: "strip" }] } },
      {
        label: "Size",
        sub: [
          { label: "Small", checked: k === 1, act: { shared: ["mac.scale", 1] } },
          { label: "Medium", checked: k === 1.5, act: { shared: ["mac.scale", 1.5] } },
          { label: "Large", checked: k === 2, act: { shared: ["mac.scale", 2] } },
        ],
      },
      { label: "Text Bigger", shortcut: keyHint("app.zoom_in"), act: { run: ["app.zoom_in", {}] } },
      { label: "Text Smaller", shortcut: keyHint("app.zoom_out"), act: { run: ["app.zoom_out", {}] } },
    ];
  }

  specialItems() {
    const s = activeSpace();
    const open = (s?.tabs ?? []).filter((t) => !t.settled);
    const away = spaces().flatMap((p) => p.tabs.filter((t) => t.settled));
    return [
      { label: "Clean Up", disabled: open.length <= 1, act: { mac: "clean_up" } },
      { label: "Empty Trash…", disabled: away.length === 0, act: { dialog: { kind: "trash" } } },
      { sep: true },
      { label: "Next Agent", shortcut: keyHint("agent.next"), act: { run: ["agent.next", {}] } },
      { label: "Previous Agent", shortcut: keyHint("agent.prev"), act: { run: ["agent.prev", {}] } },
      { sep: true },
      { label: "Sleep", shortcut: keyHint("window.minimize"), act: { run: ["window.minimize", {}] } },
      { label: "Restart", act: { mac: "boot" } },
      { label: "Shut Down", act: { run: ["layout.switch", { name: "main" }] } },
    ];
  }

  helpItems() {
    return [
      { label: "Herdr Help", shortcut: keyHint("app.help"), act: { run: ["app.help", {}] } },
      { label: "Show Balloons", disabled: true },
      { sep: true },
      { label: "What's New in Herdr", act: { run: ["app.whats_new", {}] } },
      { label: "Check for Updates…", act: { run: ["app.settings", { section: "updates" }] } },
    ];
  }

  appItems() {
    const s = activeSpace();
    const all = panes();
    const tabs = (s?.tabs ?? []).map((t) => {
      const p = lead(all, t.id);
      return {
        label: t.name,
        ...programItem(p?.program),
        checked: t.active && !t.settled,
        act: { run: ["tab.select", { id: t.id }] },
      };
    });
    return [
      { label: "Hide Herdr", shortcut: keyHint("app.hide"), act: { run: ["app.hide", {}] }, disabled: !isMac() },
      { label: "Hide Others", shortcut: keyHint("app.hide_others"), act: { run: ["app.hide_others", {}] }, disabled: !isMac() },
      { label: "Show All", act: { run: ["app.show_all", {}] }, disabled: !isMac() },
      { sep: true },
      ...(tabs.length ? tabs : [{ label: "(no tabs)", disabled: true }]),
    ];
  }

  items(key) {
    return {
      sheep: () => this.sheepItems(),
      file: () => this.fileItems(),
      edit: () => this.editItems(),
      view: () => this.viewItems(),
      special: () => this.specialItems(),
      help: () => this.helpItems(),
      app: () => this.appItems(),
    }[key]();
  }

  open(key) {
    const k = scale();
    const b = this.bounds[key] ?? this.guess(key);
    const at = b ? { x: key === "app" ? Math.max(0, b.x + b.width - this.menuWidth(key)) : b.x, y: b.y + b.height - 1 * k } : undefined;
    const id = openMenu(this.items(key), at, { owner: key });
    setShared("mac.menu.top", id);
    setShared("mac.menu.owner", key);
  }

  /** Where a title sits before the pointer has crossed it (a menu opened by key). */
  guess(key) {
    const k = scale();
    const order = [["sheep", 32], ["file", 18 + 4 * 7.4], ["edit", 18 + 4 * 7.4], ["view", 18 + 4 * 7.4], ["special", 18 + 7 * 7.4], ["help", 18 + 4 * 7.4]];
    let x = isMac() ? 74 : 6;
    for (const [name, w] of order) {
      if (name === key) return { x: x * k, y: 0, width: w * k, height: 20 * k };
      x += w;
    }
    const win = this.size?.width;
    if (key === "app" && win) return { x: win - 160 * k, y: 0, width: 160 * k, height: 20 * k };
    return null;
  }

  menuWidth(key) {
    // The application menu opens leftwards from the bar's right edge.
    const items = this.items(key);
    const longest = Math.max(...items.map((i) => String(i.label ?? "").length + 3), 10);
    return (Math.max(110, 18 + longest * 7.4 + 60) * scale());
  }

  closeOpen() {
    const top = shared("mac.menu.top");
    for (const m of [...(shared("mac.menus") ?? [])].reverse()) run("overlay.close", { id: m.id });
    if (top) run("overlay.close", { id: top });
    setShared("mac.menus", []);
    setShared("mac.menu.owner", null);
  }

  title(u, key, content, o = {}) {
    const open = shared("mac.menu.owner") === key;
    return own(
      h_flex()
        .id(`mb-${key}`)
        .flex_none()
        .h_full()
        .px(u(o.px ?? 9))
        .gap(u(4))
        .items_center()
        .when(open, (el) => el.bg(C.hilite).text_color(C.hiliteText))
        .on_mouse_move((e) => {
          if (e.bounds) this.bounds[key] = e.bounds;
          const owner = shared("mac.menu.owner");
          // While a menu is down, sliding along the bar opens the next one.
          if (owner && owner !== key) {
            this.closeOpen();
            this.open(key);
          }
        })
        .on_mouse_down("left", (e, cx) => {
          cx.stop_propagation();
          if (e.bounds) this.bounds[key] = e.bounds;
          const closed = shared("mac.menu.closed");
          if (shared("mac.menu.owner") === key || (closed?.owner === key && Date.now() - closed.t < 300)) {
            this.closeOpen();
            return;
          }
          this.open(key);
          cx.notify();
        })
        .child(content),
    );
  }

  render(cx) {
    const u = unit();
    // Keep the bars whole Mac pixels when the zoom or the size changes.
    const z = settings()?.zoom;
    const sc = shared("mac.scale");
    if (z !== this.zoom || sc !== this.scale) {
      this.zoom = z;
      this.scale = sc;
      cx.spawn(async () => fitLayout());
    }
    const f = focused();
    const fp = panes().find((p) => p.pane === f?.pane);
    const appName = fp?.mod ? fp.title || fp.mod : fp?.program && !fp.program.shell ? fp.program.name : "Terminal";
    const busy = agents().slice(0, 8);
    const agentIcons = busy.map((a) =>
      own(
        div()
          .id(`mb-agent-${a.address}`)
          .flex_none()
          .px(u(3))
          .tooltip(`${a.program?.name ?? "Agent"}: ${a.status} — ${a.space_name} ▸ ${a.tab_name}`)
          .on_click(() => run("agent.focus", { terminal: a.address }))
          .child(withBadge(u, programIcon(u, a.program, 16), a.status, 9, -3)),
      ),
    );
    const left = h_flex()
      .h_full()
      .items_center()
      .child(div().flex_none().w(u(isMac() ? 74 : 6)))
      .child(this.title(u, "sheep", icon(u, "logo", 16), { px: 8 }))
      .child(this.title(u, "file", "File"))
      .child(this.title(u, "edit", "Edit"))
      .child(this.title(u, "view", "View"))
      .child(this.title(u, "special", "Special"))
      .child(this.title(u, "help", "Help"));
    const right = h_flex()
      .h_full()
      .items_center()
      .children(agentIcons)
      .child(div().w(u(6)))
      .child(
        own(
          div()
            .id("mb-clock")
            .flex_none()
            .px(u(8))
            .tooltip(longDate(this.now))
            .on_click((_e, cx) => {
              this.showDate = !this.showDate;
              cx.notify();
            })
            .child(this.showDate ? longDate(this.now) : clock(this.now)),
        ),
      )
      .child(div().w(u(1)).h(u(14)).bg(C.shadow))
      .child(
        this.title(
          u,
          "app",
          h_flex().gap(u(5)).items_center().child(programIcon(u, fp?.program, 16)).child(div().max_w(u(140)).truncate().child(appName)),
          { px: 8 },
        ),
      );
    return root(
      u,
      h_flex()
        .id("menubar")
        .on_size_change((size) => {
          this.size = size;
        })
        .size_full()
        .bg(C.face)
        .border_b(u(1))
        .border_color(C.black)
        .justify_between()
        .items_center(),
    )
      .child(left)
      .child(right);
  }
}

function lead(all, tab) {
  const mine = all.filter((p) => p.tab === tab);
  return mine.find((p) => p.focused) ?? mine.find((p) => p.program?.agent) ?? mine[0];
}

function hidden(id) {
  const find = (n) => {
    if (!n || typeof n !== "object") return null;
    if (n.id === id) return n;
    for (const c of n.children ?? []) {
      const f = find(c);
      if (f) return f;
    }
    return null;
  };
  return Boolean(find(layout())?.hidden);
}

export { lead };
