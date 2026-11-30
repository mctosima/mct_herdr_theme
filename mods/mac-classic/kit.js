// Mac Classic's drawing kit: Platinum colors, striped title bars, window
// boxes, push buttons, menus and sounds, shared by every role of the mod.
//
// Pixels: like a 1997 Mac, everything is drawn in whole "Mac pixels".
// `unit()` gives u(n): n Mac pixels in layout px, so a 1 px line stays one
// crisp line at any zoom. The Appearance control panel picks the size
// (1x, 1.5x, 2x), which on a Retina screen are all whole device pixels.

import { div, image, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { settings, shared, setShared, playSound, run, layout, openOverlay, closeOverlay, exec, keys, window as appWindow } from "herdr";

export const C = {
  face: "#dddddd", // Platinum
  light: "#eeeeee",
  hi: "#ffffff",
  shade: "#bbbbbb",
  shadow: "#888888",
  dark: "#555555",
  black: "#000000",
  text: "#000000",
  disabled: "#999999",
  hilite: "#3333aa", // menu and list selection
  hiliteText: "#ffffff",
  lavender: "#ccccff", // text selection, the shown tab
  stripeDark: "#999999",
  inactive: "#eeeeee",
  inactiveText: "#999999",
  progress: "#6666cc",
  field: "#ffffff",
};

export const FONT = "ChicagoFLF";
export const SMALL = "Geneva"; // icon labels, small print (installed on every Mac)
export const ASSETS = "mods/mac-classic";
export const LAYOUT = "mac-classic";

export const PATTERNS = {
  violet: "Violet Weave",
  classic: "Classic Gray",
  teal: "Teal Thread",
  platinum: "Platinum Brick",
  dusk: "Dusk Stars",
};

// ---- pixels

export function scale() {
  const k = Number(shared("mac.scale"));
  return k === 1.5 || k === 2 ? k : 1;
}

export function zoom() {
  return Number(settings()?.zoom) || 1;
}

export function unit() {
  const k = scale() / zoom();
  const u = (n) => n * k;
  u.k = k;
  return u;
}

/** The root of every role: Chicago 12, black. */
export function root(u, el) {
  return el.font_family(FONT).text_size(u(12)).line_height(`${u(16)}px`).text_color(C.text);
}

/** Small print in Geneva (icon labels, captions). */
export function small(u, el) {
  return el.font_family(SMALL).text_size(u(10)).line_height(`${u(12)}px`);
}

/** A press of a control inside a window_drag bar, or a window, is the control's. */
export function own(el) {
  return el.on_mouse_down("left", (_e, cx) => cx.stop_propagation());
}

// ---- icons

/** A pixel icon: 32 px art (name.svg) or 16 px (name-sm.svg); sel: the darkened "selected" art. */
export function icon(u, name, size = 16, sel = false) {
  const file = `${name}${sel ? "-sel" : ""}${size >= 24 ? "" : "-sm"}`;
  return image(`${ASSETS}/icons/${file}.svg`).flex_none().w(u(size)).h(u(size));
}

/** A status badge (10 px): watch (working), alert (needs you), done. */
export function badge(u, status, size = 10) {
  const name = status === "working" ? "watch" : status === "blocked" ? "alert" : status === "done" ? "done" : null;
  if (!name) return null;
  let el = image(`${ASSETS}/icons/badge-${name}.svg`).flex_none().w(u(size)).h(u(size));
  if (status === "blocked") el = el.loop("opacity", { from: 0.15, to: 1, period: 900 });
  if (status === "working") el = el.loop("opacity", { from: 0.45, to: 1, period: 1400 });
  return el;
}

/** A program's icon as menu-item data: { img } or { icon }. */
export function programItem(program) {
  if (!program || program.shell || !program.icon || program.tint) return { icon: "terminal" };
  return { img: program.icon };
}

/** A program's icon: shells are the classic terminal window. */
export function programIcon(u, program, size = 16) {
  if (!program || program.shell || program.key === "shell" || !program.icon) return icon(u, "terminal", size);
  if (program.tint) {
    return div()
      .flex_none()
      .w(u(size))
      .h(u(size))
      .bg(program.tile ?? C.hilite)
      .border(u(1))
      .border_color(C.black)
      .flex()
      .items_center()
      .justify_center()
      .child(svg(program.icon).w(u(size - 5)).h(u(size - 5)).text_color(program.color ?? C.hi));
  }
  return image(program.icon).flex_none().w(u(size)).h(u(size));
}

/** An icon with a status badge in its lower right corner. */
export function withBadge(u, el, status, size = 10, at = -3) {
  const b = badge(u, status, size);
  if (!b) return el;
  return div().relative().flex_none().child(el).child(div().absolute().right(u(at)).bottom(u(at)).child(b));
}

// ---- Platinum pieces

/** The six pairs of grooves on an active title bar. */
export function stripes(u, h = 12) {
  const lines = [];
  for (let i = 0; i < h / 2; i++) {
    lines.push(div().h(u(1)).w_full().bg(C.hi));
    lines.push(div().h(u(1)).w_full().bg(C.stripeDark));
  }
  return v_flex().flex_1().min_w(u(4)).justify_center().children(lines);
}

/** A window's box: close (empty), zoom (a small square inside), collapse (a bar). */
export function windowBox(u, id, kind, onClick, tooltip) {
  const glyph =
    kind === "zoom"
      ? div().absolute().top(u(1)).left(u(1)).w(u(5)).h(u(5)).border(u(1)).border_color(C.dark)
      : kind === "collapse"
        ? v_flex().absolute().top(u(3)).left(u(1)).w(u(7)).child(div().h(u(1)).bg(C.dark)).child(div().h(u(1)).mt(u(1)).bg(C.dark))
        : null;
  const face = div()
    .id(`${id}~f`)
    .relative()
    .size_full()
    .border_t(u(1))
    .border_l(u(1))
    .border_color(C.hi)
    .bg(C.shade)
    .active((s) => s.bg(C.dark).border_color(C.dark))
    .when(Boolean(glyph), (el) => el.child(glyph));
  return own(
    div()
      .id(id)
      .flex_none()
      .w(u(11))
      .h(u(11))
      .border(u(1))
      .border_color(C.dark)
      .bg(C.shadow)
      .when(Boolean(tooltip), (el) => el.tooltip(tooltip))
      .on_click((e, cx) => onClick?.(e, cx))
      .child(face),
  );
}

/**
 * A Platinum title bar. o: { id, title, icon (element), active, boxes: { close,
 * zoom, collapse } (click handlers), height, onClick, onDouble, onRight, fill }.
 */
export function titleBar(u, o) {
  const active = o.active !== false;
  const boxes = o.boxes ?? {};
  const pad = (n) => div().flex_none().w(u(n));
  const titleText = div()
    .flex_none()
    .max_w(u(o.maxTitle ?? 420))
    .truncate()
    .text_color(active ? C.text : C.inactiveText)
    .child(o.title ?? "");
  const label = h_flex()
    .min_w(0)
    .gap(u(4))
    .px(u(6))
    .items_center()
    .when(Boolean(o.icon), (el) => el.child(o.icon))
    .child(titleText);
  let bar = h_flex()
    .id(`${o.id}-title`)
    .relative()
    .flex_none()
    .w_full()
    .map((el) => (o.fill ? el.flex_1() : el.h(u(o.height ?? 19))))
    .items_center()
    .bg(active ? C.face : C.inactive)
    .border_t(u(1))
    .border_color(active ? C.hi : C.inactive);
  if (active) {
    bar = bar
      .child(pad(5))
      .when(Boolean(boxes.close), (el) => el.child(windowBox(u, `${o.id}-close`, "close", boxes.close, "Close")).child(pad(3)))
      .child(stripes(u))
      .child(label)
      .child(stripes(u))
      .when(Boolean(boxes.zoom), (el) => el.child(pad(3)).child(windowBox(u, `${o.id}-zoom`, "zoom", boxes.zoom, o.zoomTip ?? "Zoom")))
      .when(Boolean(boxes.collapse), (el) => el.child(pad(2)).child(windowBox(u, `${o.id}-collapse`, "collapse", boxes.collapse, "Collapse")))
      .child(pad(5));
  } else {
    bar = bar.justify_center().child(label);
  }
  if (o.onDouble || o.onClick)
    bar = bar.on_click((e, cx) => {
      if (e.click_count >= 2) o.onDouble?.(e, cx);
      else o.onClick?.(e, cx);
    });
  if (o.onRight)
    bar = bar.on_mouse_down("right", (e, cx) => {
      cx.stop_propagation();
      o.onRight(e, cx);
    });
  return bar;
}

/**
 * A Platinum push button: rounded, black outline; the default one wears the
 * thick ring. o: { w, h, default, disabled, onDown }.
 */
export function button(u, id, text, onClick, o = {}) {
  const h = o.h ?? 20;
  let b = h_flex()
    .id(`${id}~btn`)
    .flex_none()
    .h(u(h))
    .px(u(12))
    .items_center()
    .justify_center()
    .rounded(u(4))
    .border(u(1))
    .border_color(o.disabled ? C.shadow : C.black)
    .bg(C.light)
    .text_color(o.disabled ? C.disabled : C.text)
    .when(!o.disabled, (el) => el.active((s) => s.bg(C.dark).text_color(C.hi)))
    .child(typeof text === "string" ? div().child(text) : text);
  if (o.w) b = b.min_w(u(o.w));
  if (o.tooltip) b = b.tooltip(o.tooltip);
  b = b.on_mouse_down("left", (e, cx) => {
    cx.stop_propagation();
    o.onDown?.(e, cx);
  });
  if (!o.disabled && onClick) b = b.on_click((e, cx) => onClick(e, cx));
  if (o.default) b = div().flex_none().p(u(1)).rounded(u(7)).border(u(2)).border_color(C.dark).child(b);
  return b;
}

/** A sunken white text field. */
export function field(u, content, o = {}) {
  return div()
    .flex()
    .flex_col()
    .border_t(u(1))
    .border_l(u(1))
    .border_color(C.shadow)
    .child(
      div()
        .flex()
        .flex_col()
        .flex_1()
        .border_r(u(1))
        .border_b(u(1))
        .border_color(C.hi)
        .child(div().flex_1().border(u(1)).border_color(C.black).bg(o.bg ?? C.field).px(u(o.px ?? 3)).py(u(o.py ?? 2)).child(content)),
    );
}

/** A Platinum group box: an etched frame with a caption. */
export function group(u, caption, body) {
  return v_flex()
    .gap(u(2))
    .child(div().px(u(2)).child(caption))
    .child(
      div()
        .border(u(1))
        .border_color(C.shadow)
        .child(div().border_t(u(1)).border_l(u(1)).border_color(C.hi).p(u(8)).child(body)),
    );
}

/** A progress bar, Mac OS 8 style: a black frame, violet fill. */
export function progress(u, frac, w = 220) {
  const f = Math.max(0, Math.min(1, frac));
  return div()
    .w(u(w))
    .h(u(12))
    .border(u(1))
    .border_color(C.black)
    .bg(C.light)
    .child(div().h_full().w(u((w - 2) * f)).bg(C.progress).border_r(u(f > 0 && f < 1 ? 1 : 0)).border_color(C.black));
}

// ---- keys: the shortcut a menu shows, from keys.json

const MOD_GLYPH = { ctrl: "⌃", alt: "⌥", shift: "⇧", cmd: "⌘" };
const KEY_GLYPH = { enter: "↩", escape: "⎋", backspace: "⌫", left: "←", right: "→", up: "↑", down: "↓", tab: "⇥", space: "Space" };

export function keyHint(action) {
  try {
    const all = keys() ?? [];
    const k = all.find((b) => b.action === action && (b.section === `layout:${LAYOUT}` || b.section === "global" || b.section === "terminal"));
    if (!k) return null;
    const parts = String(k.keys).split(" ")[0].split("-");
    const key = parts.pop();
    const mods = ["ctrl", "alt", "shift", "cmd"].filter((m) => parts.includes(m)).map((m) => MOD_GLYPH[m]).join("");
    return mods + (KEY_GLYPH[key] ?? key.toUpperCase());
  } catch {
    return null;
  }
}

// ---- menus

export const MENU = { row: 18, sep: 7, pad: 3, shadow: 2 };
const CHAR = 8.2; // Chicago 12's average advance

/** A menu's size in Mac px (shadow included). */
export function menuSize(items) {
  let rows = 0;
  let seps = 0;
  let longest = 0;
  let keysW = 0;
  for (const it of items) {
    if (it.sep) {
      seps++;
      continue;
    }
    rows++;
    longest = Math.max(longest, String(it.label ?? "").length + (it.icon || it.img ? 3 : 0));
    keysW = Math.max(keysW, (it.shortcut ?? "").length);
  }
  const w = Math.max(110, Math.round(18 + longest * CHAR + (keysW ? keysW * 10 + 22 : 0) + 22));
  const h = rows * MENU.row + seps * MENU.sep + MENU.pad * 2 + 2 + MENU.shadow;
  return { w: w + MENU.shadow, h };
}

/**
 * Opens a Platinum menu (the menu role). items: [{ label, icon, img, shortcut,
 * act: { run: [command, args], dialog, shared, url, sound, fn }, sub: [items],
 * disabled, checked, bold, sep: true }]. at: window px. o: { owner (the menu
 * bar title it hangs from), parents }. Returns its overlay id.
 */
export function openMenu(items, at, o = {}) {
  const k = scale();
  const { w, h } = menuSize(items);
  return openOverlay({
    mod: "mac-classic",
    kind: "popup",
    frame: "none",
    width: (w * k) / zoom(),
    height: (h * k) / zoom(),
    ...(at ? { at } : {}),
    props: { role: "menu", items, parents: o.parents ?? [], owner: o.owner ?? null },
  });
}

const DIALOG_W = { prompt: 400, confirm: 440, message: 420, about: 460, appearance: 460, trash: 380, info: 360 };

/** Opens a dialog (the dialog role): a movable window for prompts and panels. */
export function openDialog(kind, p = {}) {
  if (kind === "boot")
    return openOverlay({ mod: "mac-classic", kind: "dialog", frame: "none", modal: true, width: 1, height: 1, props: { role: "dialog", kind } });
  const k = scale();
  const w = p.width ?? DIALOG_W[kind] ?? 380;
  return openOverlay({
    mod: "mac-classic",
    kind: "window",
    frame: "none",
    width: (w * k) / zoom(),
    props: { role: "dialog", kind, ...p },
  });
}

// Named actions: menu items cross into an overlay as plain data, so code
// they run is registered here by name ({ mac: "open_folder" }).
const ACTIONS = {};

export function action(name, fn) {
  ACTIONS[name] = fn;
}

/** Does what a menu item says: { run, dialog, shared, url, sound, mac }. */
export function perform(act) {
  if (!act) return;
  if (act.mac) ACTIONS[act.mac]?.(act.arg);
  if (act.sound) sfx(act.sound);
  if (act.run) run(act.run[0], act.run[1] ?? {});
  if (act.dialog) openDialog(act.dialog.kind, act.dialog);
  if (act.shared) setShared(act.shared[0], act.shared[1]);
  if (act.url) {
    const mac = appWindow()?.platform === "macos";
    exec(mac ? "open" : "xdg-open", [act.url]).catch(() => {});
  }
}

export { closeOverlay };

// ---- sounds

/** Plays a Mac Classic sound unless sounds are off (settings, or the Control Strip). */
export function sfx(name) {
  if (settings()?.sounds?.enabled === false) return;
  if (shared("mac.mute") === true) return;
  try {
    playSound(`${ASSETS}/sounds/${name}.mp3`);
  } catch {}
}

// ---- paths, the colon way

/** "/Users/ann/Developer/x" -> "Herdr HD:Users:ann:Developer:x". */
export function macPath(path) {
  if (!path) return "Herdr HD:";
  const parts = String(path).split("/").filter(Boolean);
  return ["Herdr HD", ...parts].join(":");
}

/** The folder's own name, "~" at home. */
export function folderName(path, home) {
  if (!path) return "Untitled";
  if (home && path === home) return "Home";
  return String(path).split("/").filter(Boolean).pop() ?? "Herdr HD";
}

// ---- the layout: whole Mac pixels at any zoom and size

const FIT = { menubar: 20, desktop: 96, strip: 24 };

/** Sizes the layout's bars in Mac pixels for this zoom and size; true if it changed. */
export function fitLayout() {
  const l = layout();
  if (!l || typeof l !== "object") return false;
  const k = scale() / zoom();
  const want = (n) => Math.round(n * k * 1000) / 1000;
  let changed = false;
  const visit = (n) => {
    if (!n || typeof n !== "object") return;
    if (FIT[n.id] && Math.abs((n.size?.px ?? 0) - want(FIT[n.id])) > 0.01) {
      n.size = { px: want(FIT[n.id]) };
      run("layout.resize", { id: n.id, px: n.size.px });
      changed = true;
    }
    const pane = n.content?.pane;
    if (pane?.header && Math.abs((pane.header.height ?? 0) - want(20)) > 0.01) {
      pane.header.height = want(20);
      changed = true;
    }
    if (pane && Math.abs((pane.border?.width ?? 0) - want(1)) > 0.01) {
      pane.border = { width: want(1), color: C.shadow };
      pane.focus = { width: want(1), color: C.black };
      changed = true;
    }
    for (const c of n.children ?? []) visit(c);
  };
  visit(l);
  // macOS keeps its window buttons over the menu bar: center them on it.
  const mb = 20 * scale();
  const tl = [10, Math.max(4, Math.round((mb - 14) / 2 + 1))];
  if (!Array.isArray(l.traffic_lights) || l.traffic_lights[0] !== tl[0] || l.traffic_lights[1] !== tl[1]) {
    l.traffic_lights = tl;
    changed = true;
  }
  if (changed) run("layout.set", { layout: l });
  return changed;
}

/** Sets the desktop pattern (Appearance). */
export function setDesktop(name) {
  const p = PATTERNS[name] ? name : "violet";
  setShared("mac.desktop", p);
  const l = layout();
  if (!l || typeof l !== "object") return;
  l.background = { image: `${ASSETS}/img/desktop-${p}.png`, fit: "cover" };
  run("layout.set", { layout: l });
}

/** Paper (white terminals, as on a real Mac) or Night (black). */
export function setTerminal(mode) {
  const m = mode === "night" ? "night" : "paper";
  setShared("mac.term", m);
  const l = layout();
  if (!l || typeof l !== "object") return;
  l.theme = m === "night" ? "mac-classic-night" : "mac-classic";
  run("layout.set", { layout: l });
}

export function setScale(k) {
  setShared("mac.scale", k === 1.5 || k === 2 ? k : 1);
}

export function isMac() {
  return appWindow()?.platform === "macos";
}

export { h_flex, v_flex };
