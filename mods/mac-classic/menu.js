// A Platinum pull-down menu: props { items, parents, owner }. Hover opens
// submenus to the right; a choice closes the whole chain and acts. The menu
// bar title it hangs from (owner) stays highlighted while it's open.

import { div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { props, closeOverlay, setShared, shared } from "herdr";
import { C, MENU, unit, root, icon, perform, openMenu, scale } from "./kit.js";

function openMenus() {
  return shared("mac.menus") ?? [];
}

/** Closes a submenu and every submenu opened from it. */
function closeTree(id) {
  const all = openMenus();
  const doomed = all.filter((m) => m.id === id || m.parents.includes(id)).map((m) => m.id);
  if (!doomed.includes(id)) doomed.push(id);
  for (const d of doomed.reverse()) closeOverlay(d);
  setShared("mac.menus", all.filter((m) => !doomed.includes(m.id)));
}

export default class Menu {
  init(_p, cx) {
    this.at = -1;
    this.sub = null; // { id, index }
    this.focus = cx.focus_handle();
    this.focus.focus();
    const p = props() ?? {};
    this.owner = p.owner ?? null;
    if (this.owner) setShared("mac.menu.owner", this.owner);
    setShared("mac.menus", (p.parents ?? []).length ? [...openMenus(), { id: p.overlay, parents: p.parents }] : []);
    try {
      cx.bind_keys([{ keystroke: "escape", action: "mac_menu_escape", context: "MacMenu" }]);
    } catch {}
  }

  items() {
    return props()?.items ?? [];
  }

  release() {
    if (this.owner && shared("mac.menu.owner") === this.owner) {
      setShared("mac.menu.owner", null);
      setShared("mac.menu.closed", { owner: this.owner, t: Date.now() });
    }
  }

  escape() {
    if (this.sub) closeTree(this.sub.id);
    this.sub = null;
    closeOverlay(props().overlay);
    this.release();
  }

  closeAll() {
    const p = props() ?? {};
    if (this.sub) closeTree(this.sub.id);
    closeOverlay(p.overlay);
    for (const id of [...(p.parents ?? [])].reverse()) closeOverlay(id);
    setShared("mac.menus", []);
    // The top menu's owner is the bar title; release it however deep we are.
    const owner = shared("mac.menu.owner");
    if (owner) {
      setShared("mac.menu.owner", null);
      setShared("mac.menu.closed", { owner, t: Date.now() });
    }
  }

  choose(it) {
    if (!it || it.disabled || it.sep || it.sub) return;
    this.closeAll();
    perform(it.act);
  }

  openSub(i, bounds) {
    const it = this.items()[i];
    if (this.sub && this.sub.index === i) return;
    if (this.sub) {
      closeTree(this.sub.id);
      this.sub = null;
    }
    if (!it?.sub || it.disabled) return;
    const k = scale();
    const p = props() ?? {};
    const at = bounds ? { x: bounds.x + bounds.width - 2 * k, y: bounds.y - (MENU.pad + 1) * k } : undefined;
    const id = openMenu(it.sub, at, { parents: [...(p.parents ?? []), p.overlay] });
    this.sub = { id, index: i };
  }

  move(d) {
    const items = this.items();
    if (!items.length) return;
    let i = this.at;
    for (let n = 0; n < items.length; n++) {
      i = (i + d + items.length) % items.length;
      if (!items[i].sep && !items[i].disabled) break;
    }
    this.at = i;
  }

  key(e, cx) {
    const items = this.items();
    switch (e.key) {
      case "down":
        this.move(1);
        break;
      case "up":
        this.move(-1);
        break;
      case "right":
        if (items[this.at]?.sub) this.openSub(this.at, null);
        break;
      case "left":
      case "escape":
        this.escape();
        break;
      case "enter":
      case "space":
        if (items[this.at]?.sub) this.openSub(this.at, null);
        else this.choose(items[this.at]);
        break;
      default: {
        // Typing a letter jumps to the first item starting with it.
        const ch = (e.key_char ?? e.key ?? "").toLowerCase();
        if (ch.length !== 1) return;
        const i = items.findIndex((it) => !it.sep && !it.disabled && String(it.label ?? "").toLowerCase().startsWith(ch));
        if (i < 0) return;
        this.at = i;
      }
    }
    cx.stop_propagation();
    cx.notify();
  }

  row(u, it, i) {
    if (it.sep)
      return div()
        .h(u(MENU.sep))
        .flex()
        .flex_col()
        .justify_center()
        .child(div().h(u(1)).w_full().bg(C.shadow))
        .child(div().h(u(1)).w_full().bg(C.hi));
    const on = i === this.at && !it.disabled;
    const fg = it.disabled ? C.disabled : on ? C.hiliteText : C.text;
    const mark = it.checked ? "✓" : it.dot ? "•" : "";
    return h_flex()
      .id(`mi-${i}`)
      .h(u(MENU.row))
      .w_full()
      .items_center()
      .text_color(fg)
      .when(on, (el) => el.bg(C.hilite))
      .on_mouse_move((e, cx) => {
        if (this.at === i && (this.sub?.index === i || !it.sub)) return;
        this.at = i;
        this.openSub(i, e.bounds);
        cx.notify();
      })
      .on_click((_e, cx) => {
        if (it.sub) {
          this.openSub(i, null);
          cx.notify();
        } else this.choose(it);
      })
      .child(div().w(u(16)).flex_none().flex().justify_center().child(mark))
      .when(Boolean(it.icon), (el) => el.child(div().flex_none().pr(u(5)).child(icon(u, it.icon, 16))))
      .when(Boolean(it.img) && !it.icon, (el) => el.child(div().flex_none().pr(u(5)).child(image(it.img).w(u(16)).h(u(16)))))
      .child(div().flex_1().min_w(0).truncate().when(Boolean(it.bold), (el) => el.font_weight(700)).child(String(it.label ?? "")))
      .when(Boolean(it.shortcut), (el) => el.child(div().flex_none().pl(u(18)).child(it.shortcut)))
      .child(div().w(u(18)).flex_none().flex().justify_center().text_size(u(9)).child(it.sub ? "▶" : ""));
  }

  render(_cx) {
    const u = unit();
    const items = this.items();
    const list = v_flex()
      .flex_1()
      .min_w(0)
      .py(u(MENU.pad))
      .children(items.map((it, i) => this.row(u, it, i)));
    const sh = u(MENU.shadow);
    const shade = "#00000066";
    const box = v_flex().flex_1().min_w(0).min_h(0).bg(C.face).border(u(1)).border_color(C.black).child(list);
    return root(
      u,
      v_flex()
        .id("menu")
        .key_context("MacMenu")
        .on_action("mac_menu_escape", () => this.escape())
        .track_focus(this.focus)
        .on_key_down((e, cx) => this.key(e, cx))
        .on_mouse_down_out(() => this.release())
        .size_full(),
    )
      // The menu, then its drop shadow along the right and bottom edges.
      .child(
        h_flex()
          .flex_1()
          .min_h(0)
          .child(box)
          .child(v_flex().flex_none().w(sh).h_full().child(div().flex_none().h(sh)).child(div().flex_1().bg(shade))),
      )
      .child(h_flex().flex_none().h(sh).w_full().child(div().flex_none().w(sh)).child(div().flex_1().bg(shade)));
  }
}
