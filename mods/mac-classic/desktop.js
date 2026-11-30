// The desktop's icons, down the right edge as on a Mac: the Herdr HD disk at
// the top, every space as a folder (the shown one selected, its agents' state
// as a badge), and the Trash at the bottom (full while tabs are put away).
// One click opens a space; double-click the disk or the Trash to open them;
// right-click (control-click) for each icon's contextual menu.

import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { spaces, run } from "herdr";
import { C, unit, root, small, icon, badge, openMenu, openDialog, perform, sfx } from "./kit.js";
import { newSpaceDialog, renameSpaceDialog, closeSpaceAsk } from "./menubar.js";

export default class Desktop {
  init() {
    this.sel = null;
  }

  item(u, key, ico, text, o = {}) {
    const on = o.selected ?? this.sel === key;
    const b = badge(u, o.status, 12);
    return v_flex()
      .id(`dk-${key}`)
      .flex_none()
      .w(u(84))
      .pt(u(6))
      .pb(u(4))
      .items_center()
      .gap(u(2))
      .on_mouse_down("left", (_e, cx) => {
        cx.stop_propagation();
        this.sel = key;
        cx.notify();
      })
      .on_click((e, cx) => {
        if (o.single || e.click_count >= 2) o.open?.();
        cx.notify();
      })
      .on_mouse_down("right", (_e, cx) => {
        cx.stop_propagation();
        this.sel = key;
        if (o.menu) openMenu(o.menu());
        cx.notify();
      })
      .child(
        div()
          .relative()
          .child(icon(u, ico, 32, on))
          .when(Boolean(b), (el) => el.child(div().absolute().left(u(-4)).bottom(u(-2)).child(b))),
      )
      .child(
        small(u, div())
          .max_w(u(82))
          .px(u(2))
          .text_center()
          .bg(on ? C.black : C.hi)
          .text_color(on ? C.hi : C.text)
          .child(text),
      );
  }

  render(_cx) {
    const u = unit();
    const all = spaces();
    const away = all.flatMap((s) => s.tabs.filter((t) => t.settled));
    const items = [
      this.item(u, "disk", "disk", "Herdr HD", { open: () => openDialog("about", {}) }),
      ...all.map((s) =>
        this.item(u, s.id, s.machine ? "netfolder" : "folder", s.name, {
          selected: s.active,
          single: true,
          status: s.active ? null : s.status,
          open: () => run("space.select", { id: s.id }),
          menu: () => [
            { label: "Open", bold: true, act: { run: ["space.select", { id: s.id }] } },
            { label: "New Tab Here", act: { run: ["tab.new", { space: s.id }] } },
            { sep: true },
            { label: "Get Info", act: { dialog: { kind: "info", space: s.id } } },
            { label: "Rename…", act: { dialog: renameSpaceDialog(s) } },
            { sep: true },
            { label: "Close Space…", act: { dialog: closeSpaceAsk(s) } },
          ],
        }),
      ),
    ];
    const trash = this.item(u, "trash", away.length ? "trash-full" : "trash", "Trash", {
      open: () => openDialog("trash", {}),
      menu: () => [
        { label: "Open", bold: true, act: { dialog: { kind: "trash" } } },
        { label: "Empty Trash…", disabled: away.length === 0, act: { dialog: { kind: "trash", empty: true } } },
      ],
    });
    return root(
      u,
      v_flex()
        .id("desktop")
        .size_full()
        .items_center()
        .on_mouse_down("left", (_e, cx) => {
          this.sel = null;
          cx.notify();
        })
        .on_mouse_down("right", () => {
          openMenu([
            { label: "New Space…", act: { dialog: newSpaceDialog() } },
            { label: "Open Folder…", act: { mac: "open_folder" } },
            { sep: true },
            { label: "Get Info", disabled: true },
            { label: "Change Desktop Background…", act: { dialog: { kind: "appearance" } } },
            { sep: true },
            { label: "Clean Up", disabled: true },
          ]);
        }),
    )
      .child(v_flex().id("desktop-icons").flex_1().min_h(0).w_full().items_center().pt(u(4)).overflow_y_scroll().children(items))
      .child(div().flex_none().pb(u(4)).child(trash));
  }
}

export { perform, sfx, h_flex };
