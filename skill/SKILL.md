---
name: shell
description: When building or changing the interface of a web app on Shell, the four-column frame with Carbon's components and Stimulus controllers (wanghailei/shell), such as Nexus or Space, or when a new app's interface is about to be designed. Not for a page that does not use Shell.
---

# Shell

**INDEX.** How an app's interface is built on Shell: the rules to read, the files to copy, and the checks before it is called done.

## User Need

An app's interface looks and behaves the same in every app the master builds: one frame, the same sizes, Carbon's parts chosen and changed the same way. Done looks like: the app runs on a released Shell, unchanged, and every screen keeps the rules in `DESIGN.md`.

## Protocol

1. **Read `DESIGN.md` and the README of the Shell release the app uses, whole, before changing the interface.** `DESIGN.md` holds the rules: the frame, the sizes, the theme, and which parts of Carbon are used as they are, changed or left out, and why. The README holds the markup, the classes and the controllers.
2. **Use a released Shell unchanged.** A Rails app bundles the `shell` gem from a release tag and caches it in `vendor/cache`, as the README says; it registers Shell's controllers with `eagerLoadControllersFrom( "shell/controllers", application )` and keeps no `shell`, `column`, `carbon` or `editable` controller, and no copy of Shell's files, of its own. A page that is not a Rails app copies `shell.css` and `shell.js` from a release tag, with the version in their names.
3. **Build every screen from the frame.** Put what opens beside the page in side or more, never in an overlay. Give each row its cells: an icon cell, the title, then one cell for each element after it. Make every icon button 40 × 40 with a 16px Carbon icon. Use `.icon-button--primary` for the one button a row leads with, and `.view-switch` for two views of one list. Give the menu a menu of links one level under a row with the `submenu` helper, Carbon's side-nav menu, which the app loads. Correct one attribute where it is read with the `editable` helper, as `DESIGN.md` sets inline editing out, an attached file with `type: :file` and `accept:`, add a record at the end of its list with `editable_new`, and declare each attribute it renders in the model with `editable_attributes`.
4. **Take a rule the frame should hold into Shell.** When an app needs a rule that every app should keep, do not write it into the app: report it to the master as a change to Shell, to be added to `DESIGN.md` and `shell.css` and released.
5. **Check each screen in a browser at 1280px and 1512px wide before calling it done**, in light and in dark if the app offers both. Check that nothing covers a column, that fields are white on the grey background with no line under them, that every button is 40 × 40, that nothing moves under the pointer, and that the page does not bounce at its ends.

## Guardrails

1. Never edit a copy of Shell's files inside an app.
2. Never use Carbon's content switcher, a modal or a side panel that covers a column.
3. Never add a rule to `DESIGN.md` without the master's word: its rules are his.
