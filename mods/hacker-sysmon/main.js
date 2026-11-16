// SYSMON: a small hacker-style system monitor for the sidebar.
// CPU and memory as segmented bars, uptime, local IP, and a hex data stream.
// Polls once every 5 s with one cheap shell call; every animation is native.

import { View, div, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { theme, exec, layout } from "herdr";

const PIXEL = "PxPlus IBM VGA 8x16";
const SEGMENTS = 12;

const SCRIPT = [
  "sysctl -n hw.ncpu",
  "ps -A -o %cpu= | awk '{s+=$1} END {printf \"%d\\n\", s}'",
  "sysctl -n hw.memsize",
  "vm_stat | awk '/page size of/ {ps=$8} /Pages active/ {a=$3} /Pages wired/ {w=$4} /occupied by compressor/ {c=$5} END {printf \"%.0f\\n\", (a+w+c)*ps}'",
  "sysctl -n kern.boottime",
  "date +%s",
  "ipconfig getifaddr en0 || ipconfig getifaddr en1 || echo offline",
].join("; ");

// A fixed reel of hex lines, shown one after another by .frames().
function hexReel(count, width) {
  const hex = "0123456789ABCDEF";
  const reel = [];
  for (let i = 0; i < count; i++) {
    let line = "";
    while (line.length < width) {
      line += hex[(Math.random() * 16) | 0] + hex[(Math.random() * 16) | 0] + " ";
    }
    reel.push(line.slice(0, width));
  }
  return reel;
}

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

function uptime(sec) {
  if (!(sec > 0)) return "--";
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const pad = (n) => String(n).padStart(2, "0");
  return d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m` : `${pad(h)}h ${pad(m)}m`;
}

export default class HackerSysmon extends View {
  init(_props, cx) {
    this.stats = null;
    this.reelA = hexReel(18, 34);
    this.refresh(cx);
    cx.timer.every(5000, (cx) => this.refresh(cx));
  }

  refresh(cx) {
    cx.spawn(async (cx) => {
      try {
        const r = await exec("sh", ["-c", SCRIPT], { timeout: 4000 });
        const [ncpu, cpu, memTotal, memUsed, boot, now, ip] = r.stdout.trim().split("\n");
        const bootSec = Number((boot.match(/sec = (\d+)/) ?? [])[1]);
        this.stats = {
          cpu: Math.min(100, Math.round(Number(cpu) / Math.max(1, Number(ncpu)))),
          mem: Math.min(100, Math.round((Number(memUsed) / Number(memTotal)) * 100)),
          memGb: (Number(memUsed) / 2 ** 30).toFixed(1),
          memTotalGb: Math.round(Number(memTotal) / 2 ** 30),
          up: uptime(Number(now) - bootSec),
          ip: (ip ?? "offline").trim(),
        };
      } catch (_e) {
        // Keep the last reading; the panel is decoration.
      }
      cx.notify();
    });
  }

  bar(t, pct) {
    const filled = Math.round((pct / 100) * SEGMENTS);
    const tone = pct >= 85 ? t.blocked : pct >= 60 ? t.accent : t.ansi2;
    const cells = [];
    for (let i = 0; i < SEGMENTS; i++) {
      cells.push(div().w(6).h(8).flex_none().bg(i < filled ? tone : t.border));
    }
    return h_flex().flex_none().gap(2).items_center().children(cells);
  }

  meter(t, id, label, pct, note) {
    return h_flex().id(id).h(16).gap(8).items_center()
      .child(div().w(30).flex_none().text_color(t.dim).child(label))
      .child(this.bar(t, pct ?? 0))
      .child(div().flex_1().text_color(t.foreground).child(pct == null ? "--%" : `${String(pct).padStart(2, " ")}%`))
      .when(Boolean(note), (el) => el.child(div().flex_none().text_color(t.dim).child(note)));
  }

  line(t, label, value, color) {
    return h_flex().h(18).gap(8).items_center()
      .child(div().w(30).flex_none().text_color(t.dim).child(label))
      .child(div().flex_1().truncate().text_color(color ?? t.muted).child(value));
  }

  render() {
    const t = theme();
    const s = this.stats;
    const narrow = (find(layout(), "sidebar")?.size?.px ?? Infinity) < 160;
    if (narrow) {
      return v_flex().size_full().items_center().justify_center().gap(4).font_family(PIXEL).text_size(11)
        .child(div().size(6).bg(t.ansi2).loop("opacity", { from: 0.2, to: 1, period: 1400 }))
        .child(div().text_color(t.muted).child(s ? `${s.cpu}%` : "--"));
    }
    return v_flex().size_full().overflow_hidden().border_t(1).border_color(t.border).font_family(PIXEL).text_size(12)
      .child(h_flex().h(26).flex_none().pl(16).pr(14).items_center().justify_between().text_size(13)
        .child(h_flex().gap(8).items_center()
          .child(image("mods/retro-agents/dither.svg").w(16).h(12))
          .child(div().text_color(t.muted).child("SYSMON")))
        .child(h_flex().gap(6).items_center().text_size(11).text_color(t.ansi2)
          .child(div().size(5).bg(t.ansi2).loop("opacity", { from: 0.15, to: 1, period: 1400 }))
          .child("LIVE")))
      .child(v_flex().px(16).gap(0)
        .child(this.meter(t, "cpu", "CPU", s?.cpu))
        .child(this.meter(t, "mem", "MEM", s?.mem))
        .child(h_flex().h(16).gap(8).items_center()
          .child(div().w(30).flex_none().text_color(t.dim).child("UP"))
          .child(div().flex_none().text_color(t.muted).child(s?.up ?? "--"))
          .child(div().flex_1().truncate().text_color(t.ansi6).child(s?.ip ?? ""))))
      .child(div().px(16).pt(2).truncate().text_size(10).text_color(t.ansi2 + "55").frames(this.reelA, 350));
  }
}
