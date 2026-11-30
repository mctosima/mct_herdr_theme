// Mac Classic dialogs, one overlay each: props { kind, ... }.
//   prompt      a name: { title, text, icon, value, allowEmpty, command: { name, args } }
//   confirm     an alert: { text, icon, buttons: [{ label, default, act }] }
//   message     an alert with OK: { text, icon }
//   info        Get Info for a space: { space }
//   about       About This Herdr: memory and the agents at work
//   appearance  the control panel: desktop pattern, terminals, size, sound
//   trash       the put-away tabs: put back, or empty the Trash: { empty }
//   boot        the welcome screen with the extensions parade

import { div, image } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { props, closeOverlay, run, shared, setShared, spaces, agents, panes, exec, checking } from "herdr";
import {
  C, ASSETS, PATTERNS, unit, root, small, titleBar, button, field, group, progress, icon, programIcon, sfx, perform,
  macPath, scale, setDesktop, setTerminal, setScale, isMac,
} from "./kit.js";
import { launchable, lead } from "./menubar.js";

const TITLE = { about: "About This Herdr", appearance: "Appearance", trash: "Trash", info: "Info" };

function lines(text) {
  return String(text ?? "")
    .split("\n")
    .map((l) => div().child(l || " "));
}

function gb(bytes) {
  return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
}

export default class Dialog {
  init(p, cx) {
    this.p = p;
    this.kind = p.kind;
    this.focus = cx.focus_handle();
    this.focus.focus();
    this.text = p.value ?? "";
    this.fresh = true;
    this.emptying = Boolean(p.empty);
    if (this.kind === "confirm" || this.kind === "message") sfx("beep");
    if (this.kind === "about" && !checking()) this.memory(cx);
    if (this.kind === "boot") this.bootUp(cx);
  }

  close() {
    closeOverlay(props().overlay);
  }

  // ---- data

  memory(cx) {
    if (!isMac()) return;
    cx.spawn(async (cx) => {
      try {
        const r = await exec("sh", ["-c", "sysctl -n hw.memsize hw.pagesize; vm_stat | awk '/Pages active|Pages wired|occupied by compressor/ {gsub(\"\\\\.\",\"\",$NF); s+=$NF} END {print s}'"]);
        const [total, page, used] = r.stdout.trim().split("\n").map(Number);
        if (total) this.mem = { total, used: used * (page || 16384) };
      } catch {}
      cx.notify();
    });
  }

  bootUp(cx) {
    this.step = 0;
    const parade = ["disk", "folder", "monitor", "speaker", "terminal"].map((n) => ({ icon: n }));
    for (const a of launchable()) if (a.icon && !a.tint) parade.push({ img: a.icon });
    this.parade = parade.slice(0, 14);
    this.steps = Math.max(10, this.parade.length + 2);
    sfx("startup");
    cx.timer.every(260, (cx) => {
      this.step++;
      if (this.step > this.steps) {
        this.close();
        return;
      }
      cx.notify();
    });
  }

  // ---- keys

  key(e, cx) {
    const m = e.modifiers;
    if (this.kind === "boot") {
      if (e.key === "escape" || e.key === "enter") this.close();
      return cx.stop_propagation();
    }
    if (e.key === "escape") {
      this.close();
      return cx.stop_propagation();
    }
    if (e.key === "enter") {
      this.ok();
      return cx.stop_propagation();
    }
    if (this.kind === "prompt") {
      if (e.key === "backspace") this.text = this.fresh ? "" : this.text.slice(0, -1);
      else if ((m.control || m.platform) && e.key === "a") this.fresh = true;
      else if (m.control && e.key === "u") this.text = "";
      else if (e.key_char && !m.control && !m.platform) this.text = (this.fresh ? "" : this.text) + e.key_char;
      else return;
      if (!((m.control || m.platform) && e.key === "a")) this.fresh = false;
      cx.stop_propagation();
      cx.notify();
    }
  }

  ok() {
    const p = this.p;
    switch (this.kind) {
      case "prompt": {
        const name = this.text.trim();
        if (!name && !p.allowEmpty) return sfx("beep");
        this.close();
        run(p.command.name, { ...(p.command.args ?? {}), name });
        return;
      }
      case "confirm": {
        const b = (p.buttons ?? []).find((x) => x.default) ?? p.buttons?.[0];
        this.close();
        perform(b?.act);
        return;
      }
      case "trash":
        // Return never empties the Trash: that takes a click.
        return this.close();
      default:
        this.close();
    }
  }

  away() {
    return spaces().flatMap((s) => s.tabs.filter((t) => t.settled).map((t) => ({ s, t })));
  }

  empty() {
    const list = this.away();
    for (const { t } of list) run("tab.close", { id: t.id, confirmed: true });
    if (list.length) sfx("trash");
    this.close();
  }

  // ---- frames

  /** A movable dialog: black outline, striped title bar with a close box, Platinum body. */
  frame(u, title, body) {
    return v_flex()
      .w_full()
      .border(u(1))
      .border_color(C.black)
      .bg(C.face)
      .child(titleBar(u, { id: "dlg", title, active: true, boxes: { close: () => this.close() } }))
      .child(div().h(u(1)).bg(C.black))
      .child(div().border_t(u(1)).border_l(u(1)).border_color(C.hi).child(body));
  }

  /** An alert: no title bar, a thick Platinum frame. */
  alertFrame(u, body) {
    return div()
      .w_full()
      .border(u(1))
      .border_color(C.black)
      .bg(C.face)
      .child(
        div()
          .border(u(3))
          .border_color(C.face)
          .child(div().border(u(1)).border_color(C.shadow).child(div().border_t(u(1)).border_l(u(1)).border_color(C.hi).child(body))),
      );
  }

  buttons(u, list) {
    return h_flex().w_full().justify_end().items_center().gap(u(12)).children(list);
  }

  radio(u, id, text, on, fn) {
    return h_flex()
      .id(`radio-${id}`)
      .gap(u(6))
      .items_center()
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((_e, cx) => {
        fn();
        cx.notify();
      })
      .child(
        div()
          .flex_none()
          .w(u(12))
          .h(u(12))
          .rounded(u(6))
          .border(u(1))
          .border_color(C.black)
          .bg(C.hi)
          .flex()
          .items_center()
          .justify_center()
          .when(on, (el) => el.child(div().w(u(6)).h(u(6)).rounded(u(3)).bg(C.black))),
      )
      .child(div().child(text));
  }

  check(u, id, text, on, fn) {
    return h_flex()
      .id(`check-${id}`)
      .gap(u(6))
      .items_center()
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
      .on_click((_e, cx) => {
        fn();
        cx.notify();
      })
      .child(
        div()
          .flex_none()
          .w(u(12))
          .h(u(12))
          .border(u(1))
          .border_color(C.black)
          .bg(C.hi)
          .flex()
          .items_center()
          .justify_center()
          .text_size(u(11))
          .line_height(`${u(12)}px`)
          .child(on ? "✓" : ""),
      )
      .child(div().child(text));
  }

  input(u) {
    const v = this.text;
    return field(
      u,
      h_flex()
        .h(u(16))
        .items_center()
        .overflow_hidden()
        .child(div().when(this.fresh && Boolean(v), (el) => el.bg(C.lavender)).child(v))
        .child(div().w(u(1)).h(u(13)).bg(C.text).loop("opacity", { from: 0, to: 1, period: 1000 })),
    ).w_full();
  }

  // ---- kinds

  renderPrompt(u) {
    const p = this.p;
    return v_flex()
      .p(u(14))
      .gap(u(14))
      .child(
        h_flex()
          .gap(u(14))
          .items_start()
          .child(icon(u, p.icon ?? "folder", 32))
          .child(v_flex().flex_1().min_w(0).gap(u(8)).child(v_flex().children(lines(p.text))).child(this.input(u))),
      )
      .child(
        this.buttons(u, [
          button(u, "cancel", "Cancel", () => this.close(), { w: 60 }),
          button(u, "ok", "OK", () => this.ok(), { w: 60, default: true }),
        ]),
      );
  }

  renderConfirm(u) {
    const p = this.p;
    const bs = p.buttons ?? [{ label: "OK", default: true }];
    return v_flex()
      .p(u(14))
      .gap(u(16))
      .child(
        h_flex()
          .gap(u(16))
          .items_start()
          .child(icon(u, p.icon ?? "note", 32))
          .child(v_flex().flex_1().min_w(0).pt(u(2)).children(lines(p.text))),
      )
      .child(
        this.buttons(
          u,
          bs.map((b, i) =>
            button(
              u,
              `b${i}`,
              b.label,
              () => {
                this.close();
                perform(b.act);
              },
              { w: 60, default: b.default },
            ),
          ),
        ),
      );
  }

  renderInfo(u) {
    const s = spaces().find((x) => x.id === this.p.space) ?? spaces().find((x) => x.active);
    if (!s) return div().p(u(14)).child("This space is gone.");
    const row = (k, v) => h_flex().gap(u(8)).child(div().w(u(70)).flex_none().text_color(C.dark).child(k)).child(div().flex_1().min_w(0).child(v));
    const all = panes();
    const progs = [...new Set(s.tabs.map((t) => lead(all, t.id)?.program?.name).filter(Boolean))];
    return v_flex()
      .p(u(14))
      .gap(u(10))
      .child(h_flex().gap(u(12)).items_center().child(icon(u, s.machine ? "netfolder" : "folder", 32)).child(div().font_weight(700).child(s.name)))
      .child(div().h(u(1)).bg(C.shadow))
      .child(
        small(u, v_flex().gap(u(4)))
          .child(row("Kind:", s.machine ? "space on another machine" : "space"))
          .child(row("Where:", s.machine ? `${s.machine}: ${s.folder || "~"}` : macPath(s.folder)))
          .child(row("Branch:", s.branch ?? "—"))
          .child(row("Contains:", `${s.tabs.length} tab${s.tabs.length === 1 ? "" : "s"}${s.tabs.some((t) => t.settled) ? ` (${s.tabs.filter((t) => t.settled).length} put away)` : ""}`))
          .child(row("Programs:", progs.join(", ") || "—"))
          .child(row("Status:", s.status ?? "idle")),
      )
      .child(this.buttons(u, [button(u, "ok", "OK", () => this.close(), { w: 60, default: true })]));
  }

  renderAbout(u) {
    const list = agents();
    const mem = this.mem;
    const rows = list.slice(0, 8).map((a) =>
      h_flex()
        .gap(u(8))
        .items_center()
        .h(u(20))
        .child(programIcon(u, a.program, 16))
        .child(div().w(u(130)).truncate().child(a.program?.name ?? "Agent"))
        .child(small(u, div()).flex_1().min_w(0).truncate().text_color(C.dark).child(`${a.space_name} ▸ ${a.tab_name}`))
        .child(div().w(u(70)).flex_none().text_color(a.status === "blocked" ? "#cc0000" : C.text).child(a.status === "blocked" ? "needs you" : a.status)),
    );
    return v_flex()
      .p(u(14))
      .gap(u(12))
      .child(
        h_flex()
          .gap(u(16))
          .items_center()
          .child(icon(u, "logo-lg", 64).w(u(64)).h(u(64)))
          .child(
            v_flex()
              .gap(u(2))
              .child(div().text_size(u(18)).line_height(`${u(22)}px`).child("Herdr Classic"))
              .child(small(u, div()).text_color(C.dark).child("A Mac OS 8 style layout for the Herdr app"))
              .child(small(u, div()).text_color(C.dark).child(`Size: ${scale() === 1 ? "Small" : scale() === 1.5 ? "Medium" : "Large"} · Desktop: ${PATTERNS[shared("mac.desktop")] ?? PATTERNS.violet}`)),
          ),
      )
      .child(div().h(u(1)).bg(C.shadow))
      .when(Boolean(mem), (el) =>
        el.child(
          v_flex()
            .gap(u(4))
            .child(h_flex().justify_between().child(div().child("Built-in Memory:")).child(div().child(gb(mem.total))))
            .child(h_flex().justify_between().child(div().child("In Use:")).child(div().child(gb(mem.used))))
            .child(progress(u, mem.used / mem.total, 428)),
        ),
      )
      .child(
        group(
          u,
          `Agents at work (${list.length})`,
          list.length ? v_flex().children(rows) : small(u, div()).text_color(C.dark).child("No agents running. Start one from File ▸ New Agent."),
        ),
      )
      .child(this.buttons(u, [button(u, "ok", "OK", () => this.close(), { w: 60, default: true })]));
  }

  renderAppearance(u) {
    const cur = PATTERNS[shared("mac.desktop")] ? shared("mac.desktop") : "violet";
    const term = shared("mac.term") === "night" ? "night" : "paper";
    const k = scale();
    const mute = shared("mac.mute") === true;
    const swatches = Object.entries(PATTERNS).map(([key, name]) =>
      div()
        .id(`sw-${key}`)
        .flex_none()
        .w(u(74))
        .flex()
        .flex_col()
        .items_center()
        .gap(u(3))
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
        .on_click((_e, cx) => {
          setDesktop(key);
          cx.notify();
        })
        .child(
          div()
            .p(u(1))
            .border(u(2))
            .border_color(key === cur ? C.black : C.face)
            .child(image(`${ASSETS}/img/swatch-${key}.png`).w(u(48)).h(u(32)).border(u(1)).border_color(C.black)),
        )
        .child(small(u, div()).text_center().child(name)),
    );
    return v_flex()
      .p(u(14))
      .gap(u(12))
      .child(group(u, "Desktop Pattern", h_flex().gap(u(4)).flex_wrap().children(swatches)))
      .child(
        h_flex()
          .gap(u(12))
          .items_start()
          .child(
            div().flex_1().child(
              group(
                u,
                "Terminals",
                v_flex()
                  .gap(u(6))
                  .child(this.radio(u, "paper", "Paper (white)", term === "paper", () => setTerminal("paper")))
                  .child(this.radio(u, "night", "Night (black)", term === "night", () => setTerminal("night"))),
              ),
            ),
          )
          .child(
            div().flex_1().child(
              group(
                u,
                "Size",
                v_flex()
                  .gap(u(6))
                  .child(this.radio(u, "s1", "Small", k === 1, () => setScale(1)))
                  .child(this.radio(u, "s15", "Medium", k === 1.5, () => setScale(1.5)))
                  .child(this.radio(u, "s2", "Large", k === 2, () => setScale(2))),
              ),
            ),
          ),
      )
      .child(this.check(u, "sound", "Play the startup chime and alert sounds", !mute, () => setShared("mac.mute", !mute)))
      .child(this.buttons(u, [button(u, "done", "Done", () => this.close(), { w: 60, default: true })]));
  }

  renderTrash(u) {
    const list = this.away();
    if (this.emptying)
      return v_flex()
        .p(u(14))
        .gap(u(16))
        .child(
          h_flex()
            .gap(u(16))
            .items_start()
            .child(icon(u, "caution", 32))
            .child(
              v_flex()
                .flex_1()
                .pt(u(2))
                .children(
                  lines(
                    list.length
                      ? `The Trash holds ${list.length} put-away tab${list.length === 1 ? "" : "s"}.\nEmptying it closes them and quits their programs.`
                      : "The Trash is empty.",
                  ),
                ),
            ),
        )
        .child(
          this.buttons(u, [
            button(u, "cancel", "Cancel", () => this.close(), { w: 60, default: true }),
            button(u, "empty", "Empty Trash", () => this.empty(), { w: 60, disabled: !list.length }),
          ]),
        );
    const rows = list.map(({ s, t }) => {
      const p = lead(panes(), t.id);
      return h_flex()
        .gap(u(8))
        .items_center()
        .h(u(24))
        .child(programIcon(u, p?.program, 16))
        .child(div().flex_1().min_w(0).truncate().child(t.name))
        .child(small(u, div()).w(u(110)).truncate().text_color(C.dark).child(s.name))
        .child(
          button(
            u,
            `back-${t.id}`,
            "Put Back",
            () => {
              if (!s.active) run("space.select", { id: s.id });
              run("tab.select", { id: t.id });
            },
            { h: 18 },
          ),
        );
    });
    return v_flex()
      .p(u(14))
      .gap(u(10))
      .child(
        h_flex()
          .gap(u(12))
          .items_center()
          .child(icon(u, list.length ? "trash-full" : "trash", 32))
          .child(small(u, div()).text_color(C.dark).child(`${list.length} item${list.length === 1 ? "" : "s"} — tabs you put away keep running here.`)),
      )
      .child(
        field(u, v_flex().id("trash-list").max_h(u(220)).overflow_y_scroll().children(rows.length ? rows : [small(u, div()).text_color(C.dark).py(u(6)).child("Nothing here.")]), { px: 6 }),
      )
      .child(
        this.buttons(u, [
          button(u, "empty", "Empty Trash…", (_e, cx) => {
            this.emptying = true;
            cx.notify();
          }, { disabled: !list.length }),
          button(u, "ok", "Close", () => this.close(), { w: 60, default: true }),
        ]),
      );
  }

  renderBoot(u) {
    const frac = Math.min(1, (this.step ?? 0) / (this.steps ?? 10));
    const shown = this.parade.slice(0, Math.max(0, (this.step ?? 0) - 1));
    const pattern = PATTERNS[shared("mac.desktop")] ? shared("mac.desktop") : "violet";
    return div()
      .size_full()
      .relative()
      .bg("#999999")
      .child(
        div()
          .absolute()
          .top(0)
          .left(0)
          .size_full()
          .flex()
          .items_center()
          .justify_center()
          .child(
            div()
              .relative()
              .child(div().absolute().left(u(3)).top(u(3)).size_full().bg("#00000088"))
              .child(
                v_flex()
                  .relative()
                  .w(u(300))
                  .items_center()
                  .gap(u(10))
                  .py(u(20))
                  .bg(C.hi)
                  .border(u(1))
                  .border_color(C.black)
                  .child(icon(u, "logo-lg", 64).w(u(64)).h(u(64)))
                  .child(div().text_size(u(18)).line_height(`${u(24)}px`).child("Welcome to Herdr"))
                  .child(progress(u, frac, 200)),
              ),
          ),
      )
      .child(
        h_flex()
          .absolute()
          .left(u(16))
          .bottom(u(14))
          .gap(u(8))
          .children(shown.map((x) => (x.icon ? icon(u, x.icon, 32) : image(x.img).w(u(32)).h(u(32))))),
      )
      .child(small(u, div()).absolute().right(u(16)).bottom(u(14)).text_color(C.hi).child(`Desktop: ${PATTERNS[pattern]} · click to skip`));
  }

  render(_cx) {
    const u = unit();
    const p = this.p;
    if (this.kind === "boot")
      return root(u, div().id("boot").track_focus(this.focus).on_key_down((e, cx) => this.key(e, cx)).on_click(() => this.close()).size_full()).child(this.renderBoot(u));
    const alert = this.kind === "confirm" || this.kind === "message";
    const body =
      {
        prompt: () => this.renderPrompt(u),
        confirm: () => this.renderConfirm(u),
        message: () => this.renderConfirm(u),
        info: () => this.renderInfo(u),
        about: () => this.renderAbout(u),
        appearance: () => this.renderAppearance(u),
        trash: () => this.renderTrash(u),
      }[this.kind]?.() ?? div().p(u(14)).child(`Unknown dialog ${this.kind}`);
    const title = p.title ?? TITLE[this.kind] ?? "Herdr";
    return root(u, v_flex().id("dialog").track_focus(this.focus).on_key_down((e, cx) => this.key(e, cx)).w_full().min_h(0)).child(
      alert ? this.alertFrame(u, body) : this.frame(u, this.kind === "info" ? `${spaces().find((x) => x.id === p.space)?.name ?? "Space"} Info` : title, body),
    );
  }
}
