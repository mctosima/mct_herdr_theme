// Hacker status bar: the workspace-status facts (machine, branch, agents,
// palette hint) dressed as a shell prompt, with a secure-link badge,
// a scanning bar and a clock.

import { View, div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { spaces, agents, theme, run, window, keys, home } from "herdr";

const PIXEL = "PxPlus IBM VGA 8x16";
const SCAN = ["▰▱▱▱▱▱", "▰▰▱▱▱▱", "▱▰▰▱▱▱", "▱▱▰▰▱▱", "▱▱▱▰▰▱", "▱▱▱▱▰▰", "▱▱▱▱▱▰", "▱▱▱▱▱▱"];

function folder(cwd) {
  if (!cwd) return "~";
  const h = home();
  return cwd === h ? "~" : cwd.startsWith(h + "/") ? "~" + cwd.slice(h.length) : cwd;
}

const clock = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default class HackerStatus extends View {
  init(_props, cx) {
    this.time = clock();
    // The clock shows minutes, so check a few times a minute, redraw only on change.
    cx.timer.every(10000, (cx) => {
      const now = clock();
      if (now !== this.time) { this.time = now; cx.notify(); }
    });
  }

  hint() {
    const mac = window()?.platform === "macos";
    const mod = { cmd: mac ? "⌘" : "Ctrl+", ctrl: mac ? "⌃" : "Ctrl+", shift: mac ? "⇧" : "Shift+", alt: mac ? "⌥" : "Alt+", option: mac ? "⌥" : "Alt+" };
    const b = keys().find((k) => k.section === "global" && k.action === "app.palette");
    const parts = b && b.keys.endsWith("--") ? [...b.keys.slice(0, -2).split("-"), "-"] : b?.keys.split("-");
    const key = parts && parts.map((p) => mod[p.toLowerCase()] ?? p.toUpperCase()).join("");
    return key ? `${key}  commands` : "commands";
  }

  render() {
    const t = theme();
    const green = t.ansi2;
    const space = spaces().find((s) => s.active);
    const list = agents();
    const busy = list.filter((a) => a.status === "working").length;
    const needs = list.filter((a) => a.status === "blocked").length;
    const sep = () => div().flex_none().text_color(t.border).child("│");
    const label = (icon, text) => h_flex().gap(6).items_center().child(svg(`mods/workspace-chrome/${icon}.svg`).size(13)).child(text);

    return h_flex().size_full().px(14).gap(12).items_center().bg(t.chrome).border_t(1).border_color(t.border)
      .text_size(11.8).text_color(t.muted)
      // root@herdr:~/folder$ ▊
      .child(h_flex().flex_none().items_center().font_family(PIXEL).text_size(12)
        .child(div().text_color(green).child("root@herdr"))
        .child(div().text_color(t.dim).child(":"))
        .child(div().max_w(180).truncate().text_color(t.ansi4).child(folder(space?.folder)))
        .child(div().text_color(t.dim).child("$"))
        .child(div().ml(4).w(6).h(11).bg(green).loop("opacity", { from: 0, to: 1, period: 1000 })))
      .child(sep())
      .child(label(space?.machine ? "server" : "monitor", space?.machine ?? "This computer"))
      .when(Boolean(space?.branch), (el) => el.child(label("branch", space.branch)))
      .child(h_flex().gap(6).items_center()
        .child(div().size(6).rounded(3).bg(busy > 0 ? t.working : t.dim))
        .child(`${list.length} agents`)
        .when(needs > 0, (el) => el.child(div().text_color(t.blocked).child(`· ${needs} needs you`))))
      .child(div().flex_1())
      .child(h_flex().flex_none().gap(6).items_center().font_family(PIXEL).text_size(11).text_color(green)
        .child(div().child("[ SSH:SECURE ]"))
        .child(div().text_color(green + "aa").frames(SCAN, 160)))
      .child(sep())
      .child(div().id("palette").flex_none().text_color(t.dim).hover((s) => s.text_color(t.foreground))
        .on_click(() => run("app.palette")).child(this.hint()))
      .child(sep())
      .child(div().flex_none().font_family(PIXEL).text_size(12).text_color(t.accent).child(`[ ${this.time} ]`));
  }
}
