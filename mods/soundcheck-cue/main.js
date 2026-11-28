import { View, div, svg } from "gpui-kit";
import { h_flex, v_flex, ScrollHandle } from "gpui-base";
import { agents, spaces, props, run, theme, window } from "herdr";

const statusLabel = { blocked: "Needs input", working: "Working", done: "Finished", idle: "Idle" };

function focus(agent) {
  if (agent.pane) run("pane.focus", { pane: agent.pane });
  else run("terminal.peek", { terminal: agent.address });
}

function press(el, id, hint, action) {
  return el.id(id).cursor_pointer().tooltip(hint)
    .on_mouse_down("left", (_event, cx) => cx.stop_propagation()).on_click(action);
}

export default class Soundcheck extends View {
  init() { this.scroll = ScrollHandle.new(); }

  workspaces(t, list) {
    const space = spaces().find(item => item.active);
    const waiting = list.filter(agent => agent.status === "blocked").sort((a, b) => a.seq - b.seq);
    const button = (icon, hint, action) => press(h_flex(), icon, hint, action)
      .size(28).flex_none().justify_center().items_center().rounded(4)
      .hover(s => s.bg(t.hover)).child(svg("mods/workspace-chrome/" + icon + ".svg").size(15));
    return h_flex().size_full().items_center().px(12).gap(4).bg(t.chrome).text_color(t.foreground)
      .when(window()?.platform === "macos" && !window()?.fullscreen, el => el.pl(78))
      .child(press(h_flex(), "workspace-picker", "Switch workspace (⌘P)", () => run("mod.open", {name:"picker"}))
        .min_w(0).max_w(390).gap(9).px(8).h(32).items_center().rounded(4).hover(s => s.bg(t.hover))
        .child(svg("mods/workspace-chrome/folder.svg").size(16).text_color(t.accent).flex_none())
        .child(div().truncate().font_family("Helvetica Neue").font_medium().text_size(17).child(space?.name ?? "Choose workspace"))
        .child(svg("mods/workspace-chrome/chevron-down.svg").size(12).flex_none()))
      .child(button("plus", "New workspace", () => run("space.new")))
      .child(div().flex_1())
      .when(waiting.length > 0, el => el.child(press(div(), "waiting", "Open oldest waiting agent", () => focus(waiting[0]))
        .px(8).py(3).rounded(4).bg(t.blocked).text_color(t.accent_foreground).text_size(12).child(waiting.length + " waiting")))
      .child(button("layers", "Show or hide agent deck (⌘B)", () => run("layout.toggle",{id:"sidebar"})))
      .child(button("terminal", "Commands", () => run("app.palette")))
      .child(button("settings", "Settings", () => run("app.settings")));
  }

  strip(t, list) {
    const card = a => {
      const tone = t[a.status] ?? t.idle;
      const title = a.pane_name || a.title || a.tab_name || a.program.name;
      return press(v_flex(), "channel-" + a.address, title + " · " + a.space_name, () => focus(a))
        .w(208).h(55).flex_none().justify_center().px(11).gap(2).rounded(5).bg(tone)
        .border_b(3).border_color(a.focused ? "#352940" : tone).hover(s => s.border_color("#51455B"))
        .child(h_flex().gap(6).items_center()
          .child(div().flex_1().truncate().text_size(11).text_color("#382F40").child(a.program.name))
          .child(div().flex_none().text_size(10).text_color("#382F40").child(statusLabel[a.status] ?? a.status)))
        .child(div().truncate().font_family("Avenir Next").text_size(15).font_medium().text_color("#201C26").child(title));
    };
    return h_flex().size_full().min_w(0).px(12).gap(12).items_center().bg(t.canvas)
      .child(v_flex().flex_none().justify_center()
        .child(div().font_family("MonaspiceXe Nerd Font Mono").font_bold().text_size(22).text_color(t.foreground).child(String(list.length).padStart(2, "0")))
        .child(div().text_size(10).text_color(t.muted).child("AGENTS")))
      .child(h_flex().id("channels").flex_1().min_w(0).h_full().gap(5).items_center()
        .overflow_x_scrollbar().track_scroll(this.scroll).children(list.map(card))
        .when(list.length === 0, el => el.child(div().text_size(13).text_color(t.muted).child("No agents running"))));
  }

  render() {
    return props()?.workspaces ? this.workspaces(theme(), agents()) : this.strip(theme(), agents());
  }
}
