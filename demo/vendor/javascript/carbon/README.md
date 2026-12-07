# Carbon, vendored for the demo's submenu

The demo's menu holds a submenu, Carbon's UI Shell side-nav menu, which Shell draws (`submenu` helper, `shell.css`) but does not load: an app loads Carbon's components itself. The demo loads only these two, from this folder, so it still fetches nothing from outside.

| File | From | Licence |
|---|---|---|
| `side-nav-menu.js` | `@carbon/web-components` 2.67.0, `components/ui-shell/side-nav-menu` and `side-nav-menu-item`: the web components `cds-side-nav-menu` and `cds-side-nav-menu-item`, with the `lit` 3.3.3 and `@carbon/icons` 11.92.0 they import, bundled and minified by `esbuild` 0.25.0 | Apache-2.0; `lit` BSD-3-Clause |
| `LICENSE` | `@carbon/styles` 1.119.0's `LICENSE`, the Apache License 2.0 | — |
| `LICENSE-lit` | `lit` 3.3.3's `LICENSE`, the BSD 3-Clause License | — |

All three are copied unchanged from Booklet (github.com/wanghailei/booklet, commit 885b440, `booklet/assets/carbon/`), whose README says how they were extracted and how to refresh them. Never edit them by hand.
