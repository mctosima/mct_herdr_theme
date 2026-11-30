// Mac Classic: a Mac OS 8 style layout for Herdr, as one mod in roles.
// The layout and overlays give each copy props { role }:
//   menubar  the sheep menu, File Edit View Special Help, agents, clock, app menu
//   desktop  icons down the right edge: Herdr HD, spaces as folders, the Trash
//   window   a pane's Platinum title bar (the layout's pane header)
//   strip    the Control Strip and the pop-up tabs along the bottom
//   menu     a pull-down menu
//   dialog   prompts, alerts, About, Appearance, Trash, Get Info, the boot screen

import { View, div } from "gpui-kit";
import { props } from "herdr";
import MenuBar from "./menubar.js";
import Desktop from "./desktop.js";
import PaneWindow from "./window.js";
import Strip from "./strip.js";
import Menu from "./menu.js";
import Dialog from "./dialog.js";

const ROLES = { menubar: MenuBar, desktop: Desktop, window: PaneWindow, strip: Strip, menu: Menu, dialog: Dialog };

export default class MacClassic extends View {
  init(p, cx) {
    const pr = props() ?? p ?? {};
    const R = ROLES[pr.role];
    this.role = R ? new R() : null;
    this.role?.init?.(pr, cx);
  }

  render(cx) {
    if (!this.role) return div().child(`mac-classic: no role "${props()?.role}"`);
    return this.role.render(cx);
  }
}
