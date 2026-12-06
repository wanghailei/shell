# How an app built on Shell looks and behaves

Every app built on Shell follows these rules. Shell takes what is good in IBM's [Carbon Design System](https://carbondesignsystem.com) and leaves out what is not: this file says which parts of Carbon we use as they are, which we change or leave out, and why. Where `shell.css` can hold a rule, it does; the rest are for whoever builds the app to keep. When a new rule is settled, it is written here, and into `shell.css` where it can be.

## The frame

1. **One layer.** The four columns, menu, main, side and more, sit side by side on one layer and move only sideways. Nothing floats over a column: no overlay, no drawer, no modal panel. What would open over the page opens in side or more. Only a passing list, such as a dropdown's options or a tooltip, is drawn above the columns.
2. **Columns give way.** When the window is too narrow for the columns that show, they fold away, the menu first, then main, then side, and the column opened last never folds. They come back when there is room (`shell.connect`).
3. **Edges are dragged.** A pointer drags the menu's right edge and side's and more's left to widen them, and a double-click puts the width back. There is no widen button.
4. **Nothing bounces.** The page and every body stop at their ends, up and down and sideways. A trackpad never draws the page past its end, and a sideways swipe never goes back a page.
5. **Nothing moves under the pointer.** Hover changes a colour only, never a size, a border's width or a position.
6. **Only a body scrolls.** The head, neck and foot of a column stay where they are.

## Sizes

1. **A row is 40px high**, and a head, neck or foot is a row of 40px cells: an icon cell, the title, then one cell for each element after it.
2. **Every icon button is 40 × 40**, the size of its cell: Shell's `.icon-button`, the primary `.icon-button--primary`, and Carbon's `cds-icon-button`. An icon is 16px.
3. **Text sits one cell in** from a column's edges, 40px, in every row and in the body.

## The theme

1. **Carbon g10 in light, g100 in dark.** The background is g10's `#f4f4f4`; dark follows the page's `color-scheme`.
2. **Every colour is a Carbon token**, through Shell's `--shell-*` colours where Shell draws the part.
3. **The type is monospace**: 13px on 1.6, in Berkeley Mono Variable, then IBM Plex Mono.

## Carbon as it is

These parts of Carbon we use without change.

1. Its tokens, for every colour.
2. Its icons, inline, from Carbon's icon library.
3. Its web components for controls: buttons, icon buttons, text inputs, search, dropdowns, combo boxes, selects, checkboxes, toggles, tags, notifications, data tables, accordions, tooltips. Their behaviour, focus rings and error states stay Carbon's.
4. Its spacing tokens inside a body.

## Carbon changed

These parts of Carbon we use, changed as `shell.css` changes them.

1. **Fields are white on the grey background.** Carbon's g10 theme draws a field white on its `#f4f4f4` background. A page that loads Carbon's white theme gets grey fields, `#f4f4f4`, which on Shell's grey vanish into the background. Inside `#shell` a field is always the layer above the background: white in light, `#262626` in dark.
2. **No line under a field or a dropdown.** Carbon draws a 1px line under every field. White on grey is edge enough, and the line under a dropdown reads as a stray rule across the row. Focus and errors keep Carbon's outlines.
3. **Icon buttons fill their cell.** Carbon's icon button is drawn to fit its cell exactly, 40 × 40, so a row of buttons and Shell's own icon cells line up.
4. **Icon buttons are quieter at rest.** Shell's `.icon-button` shows Carbon's secondary icon colour at rest and the primary one under the pointer, a step quieter than Carbon's ghost button, so a row of tools does not shout.

## Carbon left out

These parts of Carbon we do not use.

1. **The content switcher.** It spends a row's width on words to choose between two views. Two views of one list, such as its pictures and its rows, are a `.view-switch`: two 40px icon buttons side by side, with no words, the view showing pressed.
2. **Modals, side panels and anything else that covers a column.** It breaks the one layer. Open the thing in side or more instead.

## Inline editing

Hailei set these out on 6 December 2026; the `editable` helper and controller keep them.

1. **The pencil shows only while the pointer is over a field's row**, its label as well (`editable-row`), or the keyboard is on the pencil. Its place is kept while it is unseen, so nothing moves when it shows.
2. **Only the pencil opens a field.** A page never shows rows of fields open, or rows of ✓ and ×.
3. **✓ shows only once the value has changed**, and ✓ and × sit on the field's line, touching it and each other. Until then the field runs up to ×, with no empty cell where ✓ will be. ✓ is the primary button, solid blue with a white tick; × is a plain icon button.
4. **One field is edited at a time.** Opening another leaves the open one.
5. **The field is white on the grey background**, with no line under it.
6. **Enter saves**, and Cmd or Ctrl with Enter in a textarea; **Escape cancels**; **leaving a field saves** a change. A file's field is the exception: choosing a file takes the focus to the system's dialog, so only ✓ saves it.
7. **A model names what may be edited inline**, with `editable_attributes`; the field's name comes back from the request, so the helper reads no other name from the record. What a save may write is the app's controller's to permit.
8. **A new record is made on one line where its list ends** (`editable_new`, asked for by Space's 组件库, 6 December 2026): the one row that is always open, its fields side by side with one ✓ and one × after the last. ✓ shows once anything is typed, Enter saves, Escape or × empties the row, and leaving it keeps what was typed.

Known limit: a touch screen has neither hover nor a keyboard, so there a field cannot be opened. Shell's apps are made for a MacBook, from the 14-inch MacBook Pro down to the MacBook Air, and have no phone or tablet layout.

## Hotwire

1. An app built with Rails and Hotwire bundles Shell and wires the frame with its Stimulus controllers, `shell`, `column`, `carbon` and `editable`, which the engine pins under `shell/controllers`, one file each. It keeps no copies of its own.
2. Markup and Turbo Streams change the layout through the `shell` controller's actions: `shell#showSide` and the rest.
3. Side and more each keep their own back and forward (`column`); a page in a column's body gives that column's title, neck and foot.

## Using Shell in an app

A Rails app bundles Shell from a release tag and caches it with the app, as the README says, so no server fetches it at build or deploy. A page that is not a Rails app copies `shell.css` and `shell.js` from a release tag, with the version in their names. Change none of Shell's files in the app: a rule the app needs that the frame should hold is a change to Shell, made here and released.
