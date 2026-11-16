// Hacker pane header: the shipped `pane` header styled as a tty frame.
//   >_ [ Claude Code ]::~/folder ····················· tty:t7 ⣾
// Props from the app: { pane, terminal }. Click: focus the pane.

import { View, div, svg, image } from "gpui-kit";
import { h_flex } from "gpui-base";
import { panes, props, run, theme, home, layout } from "herdr";

const PIXEL = "PxPlus IBM VGA 8x16";
const BRAILLE = ["⣾", "⣽", "⣻", "⢿", "⡿", "⣟", "⣯", "⣷"];

function paneFrame(node) {
  if (!node || node.hidden) return null;
  if (node.content?.tab && node.content.pane) return node.content.pane;
  let children = node.children ?? [];
  if (node.type === "stack") {
    const visible = children.filter((child) => !child.hidden);
    children = [visible.find((child) => child.id === node.active) ?? visible[0]];
  }
  for (const child of children) {
    const frame = paneFrame(child);
    if (frame) return frame;
  }
  return null;
}

function icon(p, size, color) {
  if (!p?.icon) return null;
  return p.tint ? svg(p.icon).size(size).flex_none().text_color(color) : image(p.icon).w(size).h(size).flex_none();
}

function folder(cwd) {
  if (!cwd) return "";
  const h = home();
  return cwd === h ? "~" : cwd.startsWith(h + "/") ? "~" + cwd.slice(h.length) : cwd;
}

export default class HackerPane extends View {
  init() { this.hovered = false; }

  me() {
    return panes().find((p) => p.pane === props()?.pane);
  }

  button(t, id, icon, command, args) {
    return div().id(id).p(3).rounded(4).text_color(t.dim)
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .on_click((_e, cx) => { cx.stop_propagation(); run(command, args); })
      .child(svg(`mods/hacker-pane/${icon}.svg`).size(14));
  }

  render() {
    const t = theme();
    const p = this.me();
    if (!p) return div();
    const name = ((p.program?.agent || p.program?.shell) && p.program.name) || p.title || p.program?.name || "shell";
    const pic = p.program?.shell ? null : icon(p.program, 14, t.dim);
    const st = p.status;
    const pane = p.pane;
    const green = t.ansi2;
    const bracket = p.focused ? green : t.dim;
    const bottom = paneFrame(layout())?.header?.position === "bottom";
    const tty = (props()?.terminal ?? "").split("/").pop();

    return h_flex().id(`hk-pane-${pane}`).size_full().px(10).gap(8).items_center()
      .bg(t.background)
      .when(bottom, (el) => el.border_t(1))
      .when(!bottom, (el) => el.border_b(1))
      .border_color(t.border)
      .text_size(12)
      .on_hover((hovered, cx) => { this.hovered = hovered; cx.notify(); })
      .on_click(() => run("pane.focus", { pane }))
      .child(div().flex_none().font_family(PIXEL).text_size(12).text_color(bracket).child(">_"))
      .when(Boolean(pic), (el) => el.child(pic))
      .child(h_flex().flex_none().items_center().max_w(300)
        .child(div().flex_none().font_family(PIXEL).text_color(bracket).child("["))
        .child(div().px(4).truncate().font_medium().text_color(t.foreground).child(name))
        .child(div().flex_none().font_family(PIXEL).text_color(bracket).child("]")))
      .child(h_flex().flex_1().min_w(0).items_center().gap(2)
        .child(div().flex_none().font_family(PIXEL).text_color(t.dim).child("::"))
        .child(div().truncate().text_color(t.dim).child(folder(p.cwd))))
      .when(Boolean(tty) && !this.hovered, (el) => el.child(div().flex_none().font_family(PIXEL).text_size(11).text_color(t.dim).child(`tty:${tty}`)))
      .when(st === "working", (el) => el.child(div().flex_none().text_size(13).text_color(t.working).frames(BRAILLE, 110)))
      .when(st === "blocked", (el) => el.child(div().flex_none().px(6).h(18).flex().items_center().bg(t.blocked + "26")
        .font_family(PIXEL).text_size(11).text_color(t.blocked).child("!! NEEDS YOU")))
      .when(st === "done", (el) => el.child(div().flex_none().font_family(PIXEL).text_size(11).text_color(t.done).child("[OK]")))
      .when(this.hovered, (el) => el
        .child(this.button(t, `hk-r-${pane}`, "split-right", "pane.split", { direction: "right", pane }))
        .child(this.button(t, `hk-d-${pane}`, "split-down", "pane.split", { direction: "down", pane }))
        .child(this.button(t, `hk-z-${pane}`, p.zoomed ? "unzoom" : "zoom", "pane.zoom", { pane }))
        .child(this.button(t, `hk-x-${pane}`, "close", "pane.close", { pane })));
  }
}
