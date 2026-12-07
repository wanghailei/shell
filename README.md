# Shell

An application's frame for the web, in one CSS file and one small JavaScript module. Up to four columns, **menu | main | side | more**, each in four rows, **head | neck | body | foot**. Only a body scrolls. Which columns show is one layout class on `#shell`, and the columns slide when it changes.

Shell was distilled from the frame of Nexus, a Rails app. Its colours, icons and type follow IBM's [Carbon Design System](https://carbondesignsystem.com). A Rails app bundles it as a gem; any other page copies `shell.css` and `shell.js`. It needs no build step.

[DESIGN.md](DESIGN.md) holds the rules every app built on Shell follows: which parts of Carbon we use as they are, which we change or leave out, and why. `skill/SKILL.md` gives them to agents as the `shell` skill.

## The markup

```html
<div id="shell" class="show-menu-main">
	<nav id="menu">
		<div class="head">…</div>
		<div class="neck">…</div>
		<div class="body">…</div>
		<div class="foot">…</div>
	</nav>
	<main id="main">  head, neck, body, foot  </main>
	<aside id="side"> head, neck, body, foot  </aside>
	<aside id="more"> head, neck, body, foot  </aside>
</div>
```

`#shell` fills the window, and the page around it does not scroll. Nothing bounces past its end: a trackpad neither draws the page or a body past it, up and down or sideways, nor goes back a page on a sideways swipe. Leave out any column you do not use. `example.html` is the whole of it as a working page; serve it over http, for example with `python3 -m http.server`, since a browser does not import modules from `file://`.

A head, neck or foot is an icon cell, the title, then one icon cell for each element after the title. Give a bar at least one element after its title, an empty `<span></span>` if need be: then every title sits one base space in from its column's edges, and a body's content sits the same distance in. Text that does not fit its cell ends in an ellipsis.

```html
<div class="head">
	<span class="logo"><svg viewBox="0 0 32 32">…</svg></span>   <!-- the menu's first cell: the app's icon -->
	<span class="title">Orders</span>
	<span></span>
</div>
<div class="head">
	<button class="icon-button" title="Show or hide the menu"><svg viewBox="0 0 32 32">…</svg></button>
	<span class="title">Order 1042</span>
	<button class="icon-button" title="Back"><svg viewBox="0 0 32 32">…</svg></button>
	<button class="icon-button" title="Forward"><svg viewBox="0 0 32 32">…</svg></button>
</div>
```

`.icon-button` fills its 40px cell as Carbon's ghost icon button does, with a 16px icon. Its icon is Carbon's secondary icon colour at rest, and the primary one with Carbon's hover background under the pointer; Carbon's own button shows the primary colour at rest. Disabled, it takes `--cds-icon-disabled`. `.logo` holds the app's icon in Carbon's interactive colour. `.title` is bold. Use icons from [Carbon's icon library](https://carbondesignsystem.com/elements/icons/library/) (Apache 2.0), inline, each a `<svg viewBox="0 0 32 32">` with its path; Shell gives it its size and colour.

`.icon-button--primary` is the one button a row may lead with, such as the + that makes a new record: the same 40px cell in Carbon's primary blue, on a `<button>` or an `<a>`. `.view-switch` holds two icon buttons side by side, such as a list's pictures and its rows, with no words; the view showing has `aria-pressed="true"`. It takes two cells of its row.

```html
<div class="head">
	<span></span>
	<span class="title">Stores</span>
	<div class="view-switch">
		<button class="icon-button" aria-pressed="true" title="Pictures"><svg viewBox="0 0 32 32">…</svg></button>
		<button class="icon-button" aria-pressed="false" title="Rows"><svg viewBox="0 0 32 32">…</svg></button>
	</div>
	<a class="icon-button icon-button--primary" href="/stores/new" title="New store"><svg viewBox="0 0 32 32">…</svg></a>
</div>
```

Inside `#shell`, Carbon's `cds-icon-button` fills its 40px cell as `.icon-button` does, and Carbon's fields (`cds-text-input`, `cds-password-input`, `cds-search`, `cds-dropdown`, `cds-combo-box`, `cds-multi-select`, `cds-select`, `cds-textarea`, `cds-number-input`, `cds-date-picker`) are white on Shell's grey in light, as in Carbon's g10 theme, with no line under them, whichever Carbon theme the page loads.

## The layouts

`#shell` has one of six classes:

| Class | Shows |
|---|---|
| `show-main` | main |
| `show-menu-main` | menu, main |
| `show-main-side` | main, side |
| `show-menu-main-side` | menu, main, side |
| `show-main-side-more` | main, side, more |
| `show-menu-main-side-more` | menu, main, side, more |

More only shows with side.

## The CSS

Everything in `shell.css` is in `@layer shell`. Name your layers **before** `shell.css` loads, with any reset before `shell`:

```html
<style>@layer reset, shell, page;</style>
<link rel="stylesheet" href="shell.css">
```

A layer ranks by where it is first named. If `shell.css` loads first, `shell` becomes the lowest layer, and a reset such as `* { padding: 0 }` takes away its insets.

Shell reads two of your page's tokens, and uses its own value where you set none:

| Property | Without yours | |
|---|---|---|
| `--base-space` | `40px` | The row height, an icon cell, and the inset |
| `--base-border` | `solid 1px` in Shell's edge colour | Around the shell, between columns, under a head, over a foot |

It declares a width and three least widths of its own. Set yours in `:root`, unlayered or in a layer after `shell`:

| Property | Default | |
|---|---|---|
| `--shell-menu-width` | `240px` | The menu needs all of it, or folds away |
| `--shell-main-min-width` | `400px` | Main takes what the other columns leave, and no less than this |
| `--shell-side-min-width` | `450px` | The least width a pointer drags side to, and the least room side needs before it folds |
| `--shell-more-min-width` | `450px` | The least width a pointer drags more to |

The menu width and the least widths may be in any unit of length, such as `px` or `rem`: Shell registers the four as lengths, so the browser gives `shell.js` each in px. A value that is no length, such as a percentage, leaves the default in place.

Side and more have no width of their own until you set `--shell-side-width` or `--shell-more-width`, or a pointer drags their edge. Until then, side on its own takes half the width that the menu leaves, up to 864px; side and more together take a third each, from 450px to 800px. Side and more give way, down to nothing, before main goes below its least width.

### Dragging an edge

Once `shell.connect()` has run (see below), a pointer widens a column by dragging its edge: the menu's right edge, side's left edge, and more's left edge, which is the line between side and more. The handle is the column's 8px nearest that edge, a `<div class="handle">` that `connect()` adds. Under the pointer, and while it is dragged, the edge takes `--shell-accent`; only its colour changes, so nothing moves.

- The menu and side take the width the pointer gives them, and main the rest; the other columns hold their widths. The line between side and more trades width between the two, and main does not move.
- No column is dragged below its least width, the menu below 160px, or main below its own least width. Where the window is short of room, side and more may already be narrower than their least widths; an edge then lets them narrow no further.
- The widths the columns have when the pointer lets go are kept in the browser's `localStorage`, under `shell-widths`, so the next page opens with them. Where the browser refuses storage, as in a frame with `sandbox="allow-scripts"`, they last while the page is open.
- A double-click on the menu's or side's edge forgets that column's width, and the column returns to its own. A double-click on the line between side and more forgets both their widths.
- `#shell` has the class `resizing` while an edge is dragged.

### Folding columns away

Once `shell.connect()` has run, the columns fold away when the window is too narrow for them, and come back when it has room again. The columns a layout shows must fit side by side, the menu at its width and the others at their least widths. Where they do not, the menu folds first, then main, then side, until the rest fit; the column opened last never folds, as it is the one being read. A folded column slides shut as a hidden one does, and is hidden from the keyboard and screen readers. The next column takes the room the others leave.

In a window 1280px wide, a 13-inch MacBook Air’s, opening more folds the menu and main away, and side and more share the window evenly, unless more was dragged to a width of its own; closing more brings them back. In a window 1512px wide, a 14-inch MacBook Pro’s, opening more folds only the menu.

- `#shell` has the class `fold-menu`, `fold-main` or `fold-side` for each folded column. Shell sets them; a page reads them, but does not set them.
- The menu `toggleMenu()` shows, whether it was hidden or folded, is the column opened last: it stays, and the next column folds in its place, rather than the columns squeezing below their least widths. It stays until the layout changes again. With side and more open in a 1280px or 1512px window, the menu shows at the first press and main folds.
- Shell refits the columns when `#shell` changes size, or its class or `style` changes. A least width the page changes elsewhere, as on `:root`, counts from the next of those.

### Colours and type

Every colour is a Carbon token. Where the page has Carbon's own tokens, such as inside a Carbon theme zone, Shell uses them; elsewhere it uses Carbon's values, from theme g10 in light and g100 in dark. Dark follows the page's `color-scheme`, so a page that offers both sets `:root { color-scheme: light dark; }`.

| Shell's colour | Carbon token | g10 | g100 |
|---|---|---|---|
| Background | `--cds-background` | `#f4f4f4` | `#161616` |
| Text | `--cds-text-primary` | `#161616` | `#f4f4f4` |
| Neck and foot text | `--cds-text-secondary` | `#525252` | `#c6c6c6` |
| Icon | `--cds-icon-secondary`, `--cds-icon-primary` under the pointer, `--cds-icon-disabled` disabled | `#525252`, `#161616`, 25% of `#161616` | `#c6c6c6`, `#f4f4f4`, 25% of `#f4f4f4` |
| Icon button under the pointer | `--cds-background-hover` | 12% of `#8d8d8d` | 16% of `#8d8d8d` |
| Logo | `--cds-interactive` | `#0f62fe` | `#4589ff` |
| Focus ring | `--cds-focus` | `#0f62fe` | `#ffffff` |
| Menu | 80% background, 20% `--cds-layer-01` | `#f6f6f6` | `#191919` |
| Borders | 80% background, 20% `--cds-border-subtle-00` | `#ebebeb` | `#1d1d1d` |

Shell keeps them as `--shell-background`, `--shell-text`, `--shell-quiet`, `--shell-icon`, `--shell-icon-hover`, `--shell-hover`, `--shell-accent`, `--shell-focus`, `--shell-menu-background` and `--shell-edge` on `#shell`, for the page's own rules to use.

The type is 13px on 1.6, in `"Berkeley Mono Variable", "IBM Plex Mono", monospace` (`--shell-font`). Shell loads no font. Where one of them is installed, the browser finds it by name; a page that serves its own font file declares an `@font-face` for it.

## The JavaScript

`shell.js` exports seven functions, each taking the `#shell` element. Five change its layout class; its other classes stay.

```js
import * as shell from "shell"

const element = document.getElementById( "shell" )
shell.toggleMenu( element )   // show or hide the menu, or show a folded menu
shell.showSide( element )     // show side, and close more
shell.hideSide( element )     // hide side, and more with it
shell.showMore( element )     // show more, and side with it
shell.hideMore( element )     // hide more, keep side
```

If `#shell` has none of the six classes, the function throws an error that names them. A column the layout hides is hidden from the keyboard and screen readers as well.

The other two give the columns their edges, for a pointer to drag, and fold columns away while the window is too narrow, and undo both:

```js
shell.connect( element )      // once the page is drawn: the edges, the widths kept from the last page, and the folds
shell.disconnect( element )   // before the page goes, as when Turbo replaces it: no edges, nothing folded
```

Connecting twice does nothing more. Without `connect()`, the frame works as before, with no edges to drag and no column folded.

## Using it

### A Rails app

Shell is a Rails engine. Bundle it from a release tag:

```ruby
# Gemfile
gem "shell", github: "wanghailei/shell", tag: "v0.10.2"
```

Then cache it with the app, so that no server fetches it from GitHub when it builds or deploys: `bundle config set cache_all true`, `bundle cache`, and commit `vendor/cache`, which then holds Shell at that tag; a server installs with `bundle install --local`. Shell needs nothing at run time but Rails, Propshaft and importmap-rails, and, for its Stimulus controllers such as inline editing, the Turbo and Stimulus an app already has, with `@hotwired/stimulus-loading` pinned: no Node, no build step, no CDN.

An app that copied an earlier Shell deletes its copies first: `app/assets/stylesheets/shell.*.css`, `vendor/javascript/shell.*.js`, and the `shell` pin in its `config/importmap.rb`. Otherwise `stylesheet_link_tag :app` still links the old stylesheet, and the app's own pin wins over the engine's, so the page runs the old JavaScript.

The engine serves `shell.css` and `shell.js`, and pins `shell` in the app's importmap. Link the stylesheet after the app's own, since `application.css` names the layers:

```erb
<%= stylesheet_link_tag :app %>
<%= stylesheet_link_tag "shell" %>
<%= javascript_importmap_tags %>
```

`stylesheet_link_tag :app, "shell"` does not work: Propshaft takes `:app` to mean only the app's own stylesheets, and drops the rest of the list.

Shell's Stimulus controllers are pinned by the engine under `shell/controllers`, one file each. Register them all where the app starts Stimulus, with `@hotwired/stimulus-loading` pinned, as `stimulus-rails` pins it; they replace any `shell`, `column`, `carbon` or `editable` controller of the app's own, which it deletes:

```js
// app/javascript/application.js, or wherever the app starts Stimulus
import { eagerLoadControllersFrom } from "@hotwired/stimulus-loading"
eagerLoadControllersFrom( "shell/controllers", application )
```

| Controller | On | What it does |
|---|---|---|
| `shell` | `#shell` | connects Shell while `#shell` is on the page; its actions `shell#toggleMenu`, `shell#showSide`, `shell#hideSide`, `shell#showMore` and `shell#hideMore` change the layout |
| `column` | side, more | each column's own back and forward (`column#back`, `column#forward`) over the pages its body's Turbo Frame has shown, and its title, neck and foot from what each page gives for them; its head leads with back and forward, then the title; the markup is in the file's comments |
| `carbon` | any element | marks the element `data-carbon="ready"` once Carbon has defined every Carbon element in it, and `"pending"` until then |
| `editable` | an inline field | the field the `editable` helper renders: see Inline editing |
| `submenu` | a submenu | the `submenu` helper attaches it: in a menu that stays across Turbo visits (`data-turbo-permanent`), the submenu takes the marking the server drew into each new page, so its current item stays the page shown |

`demo/` is a Rails app on Shell, to run and to copy from: `bin/rails db:prepare` and `bin/rails server` in it. Every standard is there to click: the menu's submenu, the menu button, side's and more's back, forward and close, a store opened in side and its details in more, the view switch, the primary button, the edges to drag, the columns that fold, each field edited inline, and a store added from the new row under main's list. Of Carbon's own components it loads only the side-nav menu's two, from its own `vendor/javascript/carbon/`: an app loads Carbon's components itself, and the demo fetches nothing from outside.

### Inline editing

One attribute of a record, corrected where it is read. The `editable` helper renders the field read, with its value and a pencil that shows only while the pointer is over the field; its place is kept, so nothing moves when it shows. The pencil opens the field, running up to a × beside it. Once the value differs from the one the field opened with, the field narrows and a ✓ shows between them, on the field's line: the primary button, solid blue with a white tick, while × stays a plain icon button, the three touching. Enter saves a field, and Cmd or Ctrl with Enter a textarea, where Enter alone starts a new line; Escape or the × closes it unchanged. Leaving a field saves a change and drops an unchanged value, and opening another field leaves the open one: one field is edited at a time. The field is white on Shell's grey, with no line under it.

Link its stylesheet with Shell's, name its layer after `shell`, and register Shell's controllers, which the engine pins under `shell/controllers`:

```erb
<%= stylesheet_link_tag "shell", "shell/editable" %>
```

```css
/* application.css */
@layer reset, shell, editable;
```

```js
// app/javascript/application.js, or wherever the app starts Stimulus
import { eagerLoadControllersFrom } from "@hotwired/stimulus-loading"
eagerLoadControllersFrom( "shell/controllers", application )   // registers "editable" with Shell's other controllers
```

In a view:

```erb
<%= editable store, :name %>
<%= editable store, :notes, type: :textarea, placeholder: "No notes" %>
<%= editable store, :region, type: :select, choices: Store::REGIONS %>
<%= editable store, :staff, type: :numeric, step: 1, min: 0 %>
<%= editable store, :drawing, type: :file, accept: ".pdf,.png,.jpg,.jpeg", placeholder: "No drawing yet" %>
<%= editable store, :created_at, text: l( store.created_at.to_date ), editable: false %>
```

The helper draws only the field. Where the page sets a label beside it, mark the two one row with `editable-row`, and the pencil shows while the pointer is anywhere over the row, its label as well, or the keyboard is in it:

```erb
<div class="editable-row">
	<dt>Name</dt>
	<dd><%= editable store, :name %></dd>
</div>
```

The types are `:text` (the default), `:textarea`, `:select`, `:numeric`, `:file`, `:relation_lookup` (a text field, as in bos), and, with Carbon's web components loaded, `:date_selector` and `:multi_select`. A save submits the record's form to its own path, or to `url:`, with two more params, `editable_attribute` and `editable_type`. The update renders the field again, read, or still open with its error under it when the record has one for that attribute, and says what happened in `side_foot_notice`. Render each field from one partial, for the page and the update alike, so a field rendered again keeps its type, choices and placeholder:

```erb
<%# app/views/stores/update.turbo_stream.erb; stores/_field renders `editable` with that attribute's options %>
<%= turbo_stream.replace dom_id( @store, params[ :editable_attribute ] ) do %>
	<%= render "stores/field", store: @store, attribute: params[ :editable_attribute ] %>
<% end %>
<%= turbo_stream.update "side_foot_notice", @store.errors.any? ? @store.errors.full_messages.to_sentence : "Saved." %>
```

A `:file` field edits an Active Storage attachment (`has_one_attached`). Opened, it is a place that asks for a file, "Drop a file here, or choose one" (the i18n key `shell.editable.file.prompt`); a click on it opens the system's dialog, limited to `accept:`, and a file dropped on it is chosen as well. The place then reads the file's name and the ✓ shows; ✓ sends the form as `multipart/form-data`. Read, the field shows the attached file's name, or its placeholder. `accept:` only guides the dialog, and a dropped file is not held to it, so the model validates the kinds it takes: a file it refuses leaves the field open with the reason under it, and the field reads, once closed, as the file saved before. Permit the attribute in the controller as any other.

The field's name comes back from the request, so each model names the attributes the helper may render, editable or read only; every Active Record model has `editable_attributes`, from the engine, with nothing to include:

```ruby
# app/models/store.rb
class Store < ApplicationRecord
	editable_attributes :name, :notes, :region, :staff, :created_at
end
```

A virtual attribute, such as a key kept in encrypted credentials, is declared the same way, with the reader and writer the model gives it. A subclass keeps its parent's names and may add its own. Any name the model does not declare raises an `ArgumentError` before the record is asked for anything, a column or a method such as `destroy` alike. A record that is not an Active Record model takes the macro with `include Shell::EditableAttributes` in its class. An app upgrading from Shell 0.5 declares, in each model, every name its pages render with the helper, or those pages raise. The controller answers a refused save with `status: :unprocessable_entity` and the same template. The demo's `StoresController`, `stores/_field` and `update.turbo_stream.erb` are the whole of it.

#### A new record on one line

`editable_new` adds a record where a list ends, on one line: a text field for each attribute, side by side, then one ✓ and one ×. ✓ shows once anything is typed, and sends the form to `url:` as a POST, as Enter does in any of the fields; × or Escape empties the row; leaving the row, or opening a field elsewhere, keeps what was typed. Each field asks for its attribute by name while empty, or by its own words in `placeholders:`. Each attribute must be declared in `editable_attributes`, as for `editable`.

```erb
<%= editable_new Category, [ :letter, :name ], url: categories_path, placeholders: { name: "New category" } %>
```

The row's id is `dom_id( Category )`, `new_category`. The app's `create.turbo_stream.erb` appends the new record to its list and draws the row again, empty; a refused record draws the row again from the record itself, with what was typed and the reasons under it, and the controller answers it with `status: :unprocessable_entity`:

```erb
<% if @category.errors.any? %>
	<%= turbo_stream.replace dom_id( Category ) do %><%= editable_new @category, [ :letter, :name ], url: categories_path %><% end %>
<% else %>
	<%= turbo_stream.append "categories", partial: "categories/category", locals: { category: @category } %>
	<%= turbo_stream.replace dom_id( Category ) do %><%= editable_new Category, [ :letter, :name ], url: categories_path %><% end %>
<% end %>
```

The demo's new store row under main's list, `stores/_new_row` and `stores/create.turbo_stream.erb`, is the whole of it.

### A menu that holds a menu

In the menu's body, a row that opens a menu of links one level under it is Carbon's UI Shell side-nav menu, `cds-side-nav-menu`, its links Carbon's `cds-side-nav-menu-item`. Carbon expands and collapses it; Shell draws it as the menu's rows, through Carbon's tokens and the parts its components expose: each row the menu's full width and 40px high, the links' titles one base space further in than the menu's, a 3px marker at its left edge in `--shell-accent` for the current link and the menu that holds it, and the current link on the hover's background. A link a mouse clicked shows no focus box, as Shell's icon buttons; the keyboard's is Carbon's. The `submenu` helper writes the markup; the link to the page shown is Carbon's `active`, with `aria-current="page"`, and the menu that holds it is `active` and opens `expanded`:

```erb
<%= submenu "Stores", [ [ "Rows", root_path( view: "rows" ) ], [ "Pictures", root_path( view: "pictures" ) ] ] %>
```

`current:` is the path of the page shown, `request.fullpath` by default. A menu kept across Turbo visits, `<nav id="menu" data-turbo-permanent>`, keeps the first page's markup, so the helper attaches Shell's `submenu` controller, which takes each new page's marking before it renders; the app registers Shell's controllers as Stimulus controllers above. Shell does not load Carbon's components: the app loads `@carbon/web-components`' `ui-shell` module, or only its `side-nav-menu` and `side-nav-menu-item`. The demo loads those two from `demo/vendor/javascript/carbon/`, copied from Booklet with their licences, and its menu holds a submenu of main's two views.

### A page that is not a Rails app

Copy `app/assets/stylesheets/shell.css` and `app/javascript/shell.js` from a release tag, such as `v0.10.2`, and put the version in their names, so a page shows which version it runs. Edit a copy only by copying a new release.

#### A page built into one file

Read both files at the tag and inline them: the CSS in a `<style>` after `@layer reset, shell;`, and the JavaScript, as it is, at the top of a `<script type="module">`, where the seven functions are then in scope by name. A page opened from disk (`file://`) cannot import module files, but it runs inline module scripts.

```sh
git clone https://github.com/wanghailei/shell.git && cd shell
git show v0.10.2:app/assets/stylesheets/shell.css
git show v0.10.2:app/javascript/shell.js
```

#### Any other page

Serve the two files with the page, or load them from jsDelivr at a tag, with integrity hashes so that a changed file is refused:

```html
<style>@layer reset, shell;</style>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/wanghailei/shell@v0.10.2/app/assets/stylesheets/shell.css" integrity="sha384-…" crossorigin="anonymous">
<script type="importmap">
	{
		"imports": { "shell": "https://cdn.jsdelivr.net/gh/wanghailei/shell@v0.10.2/app/javascript/shell.js" },
		"integrity": { "https://cdn.jsdelivr.net/gh/wanghailei/shell@v0.10.2/app/javascript/shell.js": "sha384-…" }
	}
</script>
```

Each hash is the file's at that tag. In a clone of the repository:

```sh
git show v0.10.2:app/assets/stylesheets/shell.css | openssl dgst -sha384 -binary | openssl base64 -A
```

## Working on it

```sh
mise install            # Node, pinned in mise.toml
npm install             # Playwright, and Carbon's components and Stimulus, for the browser tests; .npmrc refuses their install scripts, which report to IBM
npm test                # every change from every layout
npm run test:browser    # in Chrome: widths, dragging, scrolling, insets, sliding, keyboard, Carbon's elements, the controllers; then coverage
bin/check               # both, as whoever lands a change runs them first
```

The Rails tests run in `demo/`: `bundle install`, then `bin/rails test`.

The browser tests open a browser, so run them on a machine kept for tests, such as a Linux VM, not on your own desktop. They use Google Chrome, or the Chrome or Chromium that `SHELL_CHROME` names, such as `SHELL_CHROME=/usr/bin/chromium`; Playwright downloads none. `npm run test:browser` fails if any part of `shell.js` ran in neither suite, so run `npm test` first: the two add up.

## Licence

MIT; see `LICENSE`.

The icons in `example.html` are from IBM's Carbon icon library, under the Apache License 2.0.
