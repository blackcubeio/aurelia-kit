# aurelia-kit — Navigation

Files: `src/attributes/menu.ts`, `burger.ts`, `profile.ts`, `tabs.ts`, `badge.ts`, `pager.ts`.

## `blak-menu`

Bindable `id` (default). Reads at `attaching`: `[data-menu=close]`, `[data-menu^="toggle-button"]`.

| | Behaviour | Ref |
|---|---|---|
| open | once; `opener = activeElement`; run → before: `Overlay` open (unless from the overlay), `Opening`, `setState(menu, show)`, `setState(body, menu-page, show, source: menu)`, `aria-hidden="false"`, `trapFocus.start(opener, menu, body, –, onStop, closeButton)`; after: `Opened` | `src/attributes/menu.ts:86-106` |
| close | `trapFocus.stop()` → its `onStop` hides; a trap not started (closed in the frame it opened) → its rejection hides | `:112-121` |
| hide | run → before: `Closing`, `Overlay` close (unless from the overlay), `setState(hide)`, `menu-page` hide, `aria-hidden="true"`; after: `Closed` | `:123-139` |
| close triggers | `[data-menu=close]`, Escape (trap), a click on an `<a>` of the open menu (the link is followed), `Menu` close/toggle, `OverlayStatus.closing` | `:147-162`, `:229-255` |
| outside of the trap | `<body>`: the click that opened it is outside the menu; the overlay covers the rest | `:80-85`, `:100` |
| sublists | `toggle-button-ID` ↔ `toggle-list-ID` (`hidden`), `svg[data-menu=icon]` show/hide, `aria-expanded`; accordion; `IStorageService` key `toggle-list-ID` (boolean), restored at `attaching`; a button added later linked on its first click | `:184-228` |

## `blak-burger`

Click → `preventDefault`, `Menu { open }` without id: every menu (`src/attributes/burger.ts:33-37`).

## `blak-profile`

Bindable `id` (default). Reads `[data-profile=toggle]`, `[data-profile=panel]` at `attaching`.

| | Behaviour | Ref |
|---|---|---|
| open | `aria-expanded="true"`; `trapFocus.start(toggle, panel, element, –, onStop, first a/button of the panel)` then `hidden = false`, run → before: `Opening`, next frame `setState(profile, show)`; after: `Opened` | `src/attributes/profile.ts:89-114` |
| close | `trapFocus.stop()` → onStop: `aria-expanded="false"`, run → before: `Closing`, next frame `setState(hide)`; after: `hidden = true`, `Closed` | `:73-87`, `:116-119` |
| triggers | toggle click, Escape, click outside the element, `Profile` open/close/toggle | `:63-71`, `:121-134` |

## `blak-tabs`

| | Behaviour | Ref |
|---|---|---|
| classes | `className` of the first `[data-tabs^="tab-"][aria-selected="true"]` / `"false"`, read once at `attaching` | `src/attributes/tabs.ts:22-32` |
| tab click | that index: active `className`, `aria-selected="true"`; others inactive; `panel-N` `hidden = false`, `aria-hidden="false"`, others hidden; the `select` set and a bubbling `change` dispatched | `:58-89` |
| select change | clicks `[data-tabs="tab-<value>"]` | `:91-99` |
| index | `tab-N` / `panel-N` without N → `'0'` | `:104-110` |

## `blak-badge`

Bindable `id` (default). `[data-badge=remove]` click or `Badge { remove }` targeted → subscription disposed, element
removed, `BadgeStatus { removed, id }` (`src/attributes/badge.ts:39-62`).

## `blak-pager`

`[data-pager="select"]` change → click on `[data-pager="page-<value>"]` (`src/attributes/pager.ts:37-45`). No channel.
