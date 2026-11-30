// A pane's title bar (the layout's pane header), Platinum style: the focused
// pane's is striped with its close box on the left and the zoom and collapse
// boxes on the right; the others are flat and gray. Close quits the pane,
// zoom fills the tab with it, collapse puts the tab away into the pop-up tabs
// at the bottom (double-click the title does the same). Right-click for more.

import { div } from "gpui-kit";
import { panes, props, run, home } from "herdr";
import { C, unit, root, titleBar, programIcon, withBadge, openMenu, folderName } from "./kit.js";

export function paneTitle(p) {
  if (!p) return "";
  if (p.name) return p.name;
  if (p.mod) return p.title || p.mod;
  const prog = p.program;
  const where = folderName(p.cwd, home());
  if (!prog || prog.shell) return where;
  const t = (p.title ?? "").trim();
  return t && t !== prog.name ? `${prog.name} — ${t}` : `${prog.name} — ${where}`;
}

export default class PaneWindow {
  init() {}

  render(_cx) {
    const u = unit();
    const id = props()?.pane;
    const p = panes().find((x) => x.pane === id);
    const active = Boolean(p?.focused);
    const zoomed = Boolean(p?.zoomed);
    const menu = () =>
      openMenu([
        { label: zoomed ? "Unzoom Window" : "Zoom Window", act: { run: ["pane.zoom", { pane: id }] } },
        { label: "Collapse (Put Away Tab)", act: { run: ["tab.settle", { id: p?.tab }] } },
        { sep: true },
        { label: "Split Right", act: { run: ["pane.split", { direction: "right", pane: id }] } },
        { label: "Split Down", act: { run: ["pane.split", { direction: "down", pane: id }] } },
        { sep: true },
        {
          label: "Rename Window…",
          act: { dialog: { kind: "prompt", title: "Rename Window", text: "Type a name for this window (empty: its own title):", icon: "terminal", value: p?.name ?? "", allowEmpty: true, command: { name: "pane.rename", args: { pane: id } } } },
        },
        { label: "Close Window", act: { run: ["pane.close", { pane: id }] } },
      ]);
    const ico = withBadge(u, programIcon(u, p?.program, 16), p?.status, 9, -3);
    const bar = titleBar(u, {
      id: `pw-${id}`,
      fill: true,
      title: paneTitle(p),
      active,
      icon: ico,
      maxTitle: 640,
      boxes: {
        close: () => run("pane.close", { pane: id }),
        zoom: () => run("pane.zoom", { pane: id }),
        collapse: () => run("tab.settle", { id: p?.tab }),
      },
      zoomTip: zoomed ? "Unzoom" : "Zoom",
      onClick: () => run("pane.focus", { pane: id }),
      onDouble: () => run("tab.settle", { id: p?.tab }),
      onRight: menu,
    });
    return root(u, div().size_full().flex().flex_col().bg(active ? C.face : C.inactive))
      .child(bar)
      .child(div().flex_none().h(u(1)).w_full().bg(active ? C.black : C.shadow));
  }
}
