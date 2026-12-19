# Navigation

## `blak-menu`

The side menu, rendered by `Bleet::sidebar()->…->render()`:

```html
<aside blak-menu class="fixed inset-y-0 left-0 … -translate-x-full lg:translate-x-0 transition-transform …"
       data-menu-show="translate-x-0"
       data-menu-hide="-translate-x-full"
       data-menu-page-show="overflow-hidden"
       data-menu-page-hide="">
    <button type="button" data-menu="close">…</button>
    …
    <li>
        <button type="button" data-menu="toggle-button-pages" aria-expanded="false">
            Pages
            <svg data-menu="icon" data-menu-show="rotate-180" data-menu-hide="">…</svg>
        </button>
        <ul data-menu="toggle-list-pages" hidden>…</ul>
    </li>
</aside>
```

### Opening and closing

- `MenuAction.Open`, `Close`, `Toggle` on `Channels.Menu`.
- Open: the overlay opens, the show classes of the menu are set, `aria-hidden="false"`; the focus is trapped in the
  menu (`ITrapFocusService`), on `[data-menu=close]` first.
- `[data-menu=close]`, Escape, a click on a link of the menu (the link is followed), `MenuAction.Close`: the hide
  classes, the overlay closed, `aria-hidden="true"`; the focus goes back to what opened the menu (the burger).
- The overlay closing (`OverlayStatus.Closing`, a click on it) closes the menu; the menu does not close the overlay
  again.
- The page follows: `<body>` takes the classes of `data-menu-page-show` of the menu while it is open, of
  `data-menu-page-hide` once closed — `overflow-hidden` keeps the page from scrolling under it. Without these
  attributes, the page is left as it is.
- `MenuStatus.Opening`, `Opened`, `Closing`, `Closed` on `Channels.MenuStatus`, with its id.

### The lists

- `[data-menu=toggle-button-ID]` shows or hides `[data-menu=toggle-list-ID]` (`hidden`), sets the show or hide classes
  of its `svg[data-menu=icon]` and its `aria-expanded`.
- Accordion: opening a list closes the other ones.
- The state of each list is kept in `localStorage` under `toggle-list-ID` (`IStorageService`) and restored when the
  menu is attached.
- A button added after the menu is attached is linked on its first click.

## `blak-burger`

The button that opens the menu, rendered by the `Header` widget:

```html
<button type="button" blak-burger>…</button>
```

A click publishes `MenuAction.Open` on `Channels.Menu`.

## `blak-profile`

The user menu, rendered by `Bleet::profile()->…->render()`. The value of the attribute is its id:

```html
<div blak-profile class="relative">
    <button type="button" data-profile="toggle" aria-haspopup="menu" aria-expanded="false">…</button>
    <div data-profile="panel" hidden
         class="absolute … transition opacity-0 scale-95 pointer-events-none"
         data-profile-show="opacity-100 scale-100"
         data-profile-hide="opacity-0 scale-95 pointer-events-none">
        <a href="…">…</a>
    </div>
</div>
```

- A click on `[data-profile=toggle]` opens the panel: `aria-expanded="true"`, `hidden` removed, the show classes on the
  next frame, the focus trapped in the panel on its first link or button — Tab loops, the arrows move.
- A second click, Escape, a click outside, `ProfileAction.Close`: the hide classes, then `hidden` once the transition
  has ended; the focus goes back to the toggle.
- `ProfileAction.Open`, `Close`, `Toggle` on `Channels.Profile`; `ProfileStatus.*` on `Channels.ProfileStatus`, with
  its id.

## `blak-tabs`

Tabs, rendered by the `Tab` widget:

```html
<div blak-tabs>
    <select data-tabs="select" aria-label="…">
        <option value="0" selected>Profile</option>
        <option value="1">Settings</option>
    </select>
    <nav aria-label="…">
        <button type="button" role="tab" data-tabs="tab-0" aria-selected="true" class="… active classes">Profile</button>
        <button type="button" role="tab" data-tabs="tab-1" aria-selected="false" class="… inactive classes">Settings</button>
    </nav>
    <div role="tabpanel" data-tabs="panel-0" aria-hidden="false">…</div>
    <div role="tabpanel" data-tabs="panel-1" aria-hidden="true" hidden>…</div>
</div>
```

- The classes of an active and of an inactive button are read once, on the first `[aria-selected=true]` and
  `[aria-selected=false]` buttons.
- A click on `[data-tabs=tab-N]` gives it the active classes and `aria-selected="true"`, the other buttons the inactive
  ones; it shows `[data-tabs=panel-N]` (`hidden` removed, `aria-hidden="false"`), hides the other panels, and sets the
  select to `N`.
- Changing the select (a narrow screen) clicks the matching button.

## `blak-badge`

A removable badge. The value of the attribute is its id:

```html
<span blak-badge="tag-12">Draft <button type="button" data-badge="remove">…</button></span>
```

A click on `[data-badge=remove]`, or `BadgeAction.Remove` on `Channels.Badge`, removes the element and publishes
`BadgeStatus.Removed` with its id on `Channels.BadgeStatus`. `BadgeAction.Remove` without id removes every badge.

## `blak-pager`

The pager of a list, rendered by the `Pager` widget: changing its `[data-pager=select]` (a narrow screen) clicks the
link `[data-pager=page-N]` of the page chosen.

```html
<nav blak-pager>
    <select data-pager="select">…</select>
    <a href="?page=2" data-pager="page-2">2</a>
</nav>
```

In a SPA, the pager is an element of the application that extends `AbstractPager`. See
[abstract-components.md](abstract-components.md).
