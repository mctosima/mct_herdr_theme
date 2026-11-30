// The bottom edge: the Control Strip on the left (sound, size, paper/night
// terminals) and the shown space's tabs as Mac OS 8 pop-up window tabs.
// The shown tab is lavender; a put-away tab is gray; a click shows a tab, a
// click on the shown one puts it away. A tab whose agent needs you blinks.

import { div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { spaces, panes, run, shared, setShared } from "herdr";
import { C, unit, root, own, icon, programIcon, withBadge, openMenu, openDialog, scale, setTerminal, sfx } from "./kit.js";
import { lead } from "./menubar.js";
import { renameTabDialog, closeTabAsk } from "./menubar.js";

export default class Strip {
  init() {}

  module(u, id, ico, tip, fn) {
    return own(
      div()
        .id(`cs-${id}`)
        .flex_none()
        .w(u(24))
        .h(u(18))
        .flex()
        .items_center()
        .justify_center()
        .border_r(u(1))
        .border_color(C.shadow)
        .tooltip(tip)
        .active((s) => s.bg(C.shadow))
        .on_click((_e, cx) => {
          fn();
          cx.notify();
        })
        .child(icon(u, ico, 16)),
    );
  }

  controlStrip(u) {
    const mute = shared("mac.mute") === true;
    const night = shared("mac.term") === "night";
    const k = scale();
    const next = k === 1 ? 1.5 : k === 1.5 ? 2 : 1;
    return h_flex()
      .flex_none()
      .h(u(20))
      .items_center()
      .bg(C.face)
      .border_t(u(1))
      .border_r(u(1))
      .border_color(C.black)
      .rounded_tr(u(4))
      .child(this.module(u, "sound", mute ? "speaker-mute" : "speaker", mute ? "Sound: off" : "Sound: on", () => setShared("mac.mute", !mute)))
      .child(this.module(u, "size", "monitor", `Size: ${k === 1 ? "Small" : k === 1.5 ? "Medium" : "Large"} (click for ${next === 1 ? "Small" : next === 1.5 ? "Medium" : "Large"})`, () => setShared("mac.scale", next)))
      .child(this.module(u, "term", night ? "night" : "paper", night ? "Terminals: Night" : "Terminals: Paper", () => setTerminal(night ? "paper" : "night")))
      .child(
        own(
          div()
            .id("cs-panel")
            .flex_none()
            .w(u(10))
            .h(u(18))
            .flex()
            .items_center()
            .justify_center()
            .tooltip("Appearance…")
            .on_click(() => openDialog("appearance", {}))
            .child(div().w(u(2)).h(u(10)).border_l(u(1)).border_r(u(1)).border_color(C.dark)),
        ),
      );
  }

  tab(u, t, all) {
    const p = lead(all, t.id);
    const shown = t.active && !t.settled;
    const need = t.status === "blocked";
    const face = h_flex()
      .id(`pt-${t.id}`)
      .min_w(u(60))
      .max_w(u(190))
      .h(u(20))
      .px(u(8))
      .gap(u(5))
      .items_center()
      .rounded_t(u(6))
      .border_t(u(1))
      .border_l(u(1))
      .border_r(u(1))
      .border_color(C.black)
      .bg(shown ? C.lavender : C.face)
      .when(need, (el) => el.bg("#ffdddd"))
      .text_color(t.settled ? C.dark : C.text)
      .tooltip(`${t.name}${p?.program ? ` — ${p.program.name}` : ""}${t.status ? ` (${t.status})` : ""}${t.settled ? " · put away" : ""}`)
      .on_click(() => {
        if (shown) run("tab.settle", { id: t.id });
        else run("tab.select", { id: t.id });
      })
      .on_mouse_down("right", (_e, cx) => {
        cx.stop_propagation();
        openMenu([
          { label: "Open", bold: true, disabled: shown, act: { run: ["tab.select", { id: t.id }] } },
          { label: "Put Away", disabled: t.settled, act: { run: ["tab.settle", { id: t.id }] } },
          { sep: true },
          { label: "Move Left", act: { run: ["tab.move", { id: t.id, by: -1 }] } },
          { label: "Move Right", act: { run: ["tab.move", { id: t.id, by: 1 }] } },
          { label: "Rename…", act: { dialog: renameTabDialog(t) } },
          { sep: true },
          { label: "Close Tab…", act: { dialog: closeTabAsk(t) } },
        ]);
      })
      .child(withBadge(u, programIcon(u, p?.program, 16), t.status, 9, -3))
      .child(div().flex_1().min_w(0).truncate().when(shown, (el) => el.font_weight(700)).child(t.name));
    return own(need ? face.loop("opacity", { from: 0.55, to: 1, period: 900 }) : face);
  }

  render(_cx) {
    const u = unit();
    const s = spaces().find((x) => x.active);
    const all = panes();
    const tabs = (s?.tabs ?? []).map((t) => this.tab(u, t, all));
    const plus = own(
      div()
        .id("pt-new")
        .flex_none()
        .h(u(20))
        .w(u(24))
        .flex()
        .items_center()
        .justify_center()
        .rounded_t(u(6))
        .border_t(u(1))
        .border_l(u(1))
        .border_r(u(1))
        .border_color(C.dark)
        .bg(C.light)
        .text_color(C.dark)
        .tooltip("New Tab")
        .active((st) => st.bg(C.shadow))
        .on_click(() => run("tab.new", {}))
        .child("+"),
    );
    return root(u, h_flex().id("strip").size_full().items_end().border_b(u(1)).border_color(C.black))
      .child(this.controlStrip(u))
      .child(h_flex().flex_1().min_w(0).h_full().items_end().pl(u(14)).gap(u(3)).children(tabs).child(plus));
  }
}
