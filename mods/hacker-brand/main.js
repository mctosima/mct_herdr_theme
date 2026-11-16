// Hacker brand bar: a root prompt with a blinking block cursor, in place of
// the "Herdr" title. Keeps the search and sidebar buttons of workspace-chrome.

import { View, div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { theme, run, shared, setShared, window, layout } from "herdr";

const PIXEL = "PxPlus IBM VGA 8x16";

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

const narrow = () => (find(layout(), "sidebar")?.size?.px ?? Infinity) < 160;

function toggleSidebar() {
  const width = find(layout(), "sidebar")?.size?.px;
  if (!narrow()) setShared("sidebar.width", width);
  setShared("sidebar.collapsed", !narrow());
  run("layout.resize", { id: "sidebar", px: narrow() ? (shared("sidebar.width") ?? 268) : window()?.platform === "macos" ? 76 : 44 });
}

export default class HackerBrand extends View {
  button(id, icon, action) {
    const t = theme();
    return div().id(id).size(26).flex_none().flex().items_center().justify_center().rounded(6).text_color(t.muted)
      .hover((s) => s.bg(t.hover).text_color(t.foreground))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(action)
      .child(svg(`mods/workspace-chrome/${icon}.svg`).size(15));
  }

  render() {
    const t = theme();
    const green = t.ansi2;
    const collapsed = narrow();
    const mac = window()?.platform === "macos";
    const prompt = h_flex().flex_1().min_w(0).items_center().font_family(PIXEL).text_size(14)
      .child(div().flex_none().text_color(green).child("root"))
      .child(div().flex_none().text_color(t.dim).child("@"))
      .child(div().flex_none().text_color(t.accent).child("herdr"))
      .child(div().flex_none().text_color(t.dim).child(":~#"))
      .child(div().flex_none().ml(5).w(8).h(14).bg(green).loop("opacity", { from: 0, to: 1, period: 1000 }));
    return h_flex().size_full().bg(t.chrome).pl(collapsed ? 6 : 14).pr(10).gap(4).items_center()
      .when(mac && !window()?.fullscreen && !collapsed, (el) => el.pl(80))
      .when(!collapsed, (el) => el.child(prompt))
      .when(!collapsed, (el) => el.child(this.button("search", "search", () => run("mod.open", { name: "picker" }))))
      .when(!(collapsed && mac), (el) => el.child(this.button("sidebar-toggle", "sidebar", toggleSidebar)));
  }
}
