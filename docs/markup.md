# The markup

The PHP widgets render the markup; the attributes only read it. Everything the kit needs is written in the markup, and
named after the attribute: `toaster` for `blak-toaster`, `dialog` for `<blak-dialog>`, `menu` for `blak-menu`.

## Three conventions

| Markup | Meaning |
|---|---|
| `<template data-toaster="success">` | a piece of markup the attribute clones (a toast of a level, an icon, an item of a dropdown) |
| `data-toaster="title"` on an element | a place the attribute fills (a title, a content), or listens to (a close button) |
| `data-toaster-show="…"` / `data-toaster-hide="…"` | the classes of the shown and hidden states |

```html
<div blak-alert class="transition-opacity duration-300 opacity-100"
     data-alert-show="opacity-100"
     data-alert-hide="opacity-0">
    <p>Saved.</p>
    <button type="button" data-alert="close">…</button>
</div>
```

## State classes

Setting a state removes the classes of the other state, then adds its own (`setState()`, exported for the bridges):

```typescript
setState(element, 'alert', 'hide');           // removes data-alert-show, adds data-alert-hide
setState(document.body, 'menu-page', 'show', menu); // the classes read on menu, set on body
```

- An element that has the pair starts with the classes of its first state in `class` — usually the hidden one.
- An attribute absent or empty is no class: `data-password-show` without value removes nothing, adds nothing.
- The classes are read when the state is set: a widget can change them between two states.

## The `hidden` attribute

An element that must leave the layout when it is hidden also carries the HTML `hidden` attribute (the preflight of
Tailwind turns it into `display: none`); the kit sets and removes it, never a class. Opening, `hidden` is removed
first, then the show classes are set on the next frame, so that the transition runs; closing, the hide classes are
set, then `hidden` once the transition has ended.

Two exceptions:

- `blak-popover` is shown and hidden by its classes only: it is measured with `style.display = 'block'`, which
  `hidden` would defeat.
- The panel of a dropdown and its rows filtered out, the lists of the menu and the panels of the tabs have no
  transition: `hidden` alone.

## Options of an attribute

The options of an attribute are written in the multi-binding syntax of Aurelia, as the PHP widgets write them:

```html
<button blak-toaster-trigger="level: success; title: Saved; content: Done; duration: 3000">Save</button>
```

The value of an attribute without option is its id (`defaultProperty`): `blak-popover="edit"` is
`blak-popover="id: edit"`. An option that is not a string is bound:

```html
<div hidden blak-toast="level: success; content: Done; reload.bind: true"></div>
```
