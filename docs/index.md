# Documentation — @blackcube/aurelia-kit

The behavior of the Bleet widgets in an Aurelia 2 application. The server renders the markup (the PHP widgets of
`blackcube/bleet`); the kit reads it and brings it to life: it opens and closes, loads and posts, swaps the classes of
the shown and hidden states, and tells the rest of the page what it did.

## What this package gives you

```
  the server                 the page (enhanced by Aurelia)                       the rest of the page
  ──────────                 ──────────────────────────────                       ────────────────────
  <blak-dialog id="edit">    blak-dialog-trigger ─ click ─► Channels.Dialog ─────► <blak-dialog id="edit">
  <button blak-dialog-              { action: Toggle, id: 'edit', url }               GET url → the HTML of the server
     trigger="…">                                                                     showModal(), the overlay, the classes
                                                                                      its forms posted, the answer applied
                                                       Channels.DialogStatus ◄──────  Opening, Opened, Closing, Closed
                                                       Channels.Toaster      ◄──────  the toast of the answer
```

Three parts:

- **Custom attributes and elements** — `blak-*`, registered by `BlakConfiguration`. Each one reads the markup of its
  widget: the places it fills (`data-<name>="…"`), the pieces it clones (`<template data-<name>="…">`), the classes of
  its states (`data-<name>-show`, `data-<name>-hide`).
- **Channels** — the components talk through `IEventAggregator`: what one opens, another closes; a page publishes a
  toast or refreshes a zone without holding a reference to anything.
- **Abstract components** — for a SPA, where the application renders its own markup: the behavior of the dialog, the
  toaster, the dropdown and the pager, without markup, extended by the elements of the application.

## Contents

| File | Topic |
|---|---|
| [installation.md](installation.md) | Install, register `BlakConfiguration`, the options, the limit of a `baseUrl` |
| [markup.md](markup.md) | The contract of the markup: places, templates, state classes, the `hidden` attribute |
| [channels.md](channels.md) | The rule of the channels, every channel and its payload |
| [overlay-dialog.md](overlay-dialog.md) | `blak-overlay`, `<blak-dialog>`, `blak-dialog-trigger`, the answer of the server |
| [ajaxify.md](ajaxify.md) | `<blak-ajaxify>`, `blak-ajaxify-trigger`, `publishToastAndAjaxify()` |
| [toasts.md](toasts.md) | `blak-toaster`, `blak-toast`, `blak-toaster-trigger`, `IToast` |
| [alerts-popovers.md](alerts-popovers.md) | `blak-alert`, `blak-popover`, `blak-popover-trigger` |
| [navigation.md](navigation.md) | `blak-menu`, `blak-burger`, `blak-profile`, `blak-tabs`, `blak-badge`, `blak-pager` |
| [forms.md](forms.md) | `blak-password`, `blak-dropdown`, `blak-focus`, `blak-first-error`, the upload channel |
| [abstract-components.md](abstract-components.md) | `AbstractDialog`, `AbstractToaster`, `AbstractDropdown`, `AbstractPager` |
| [transitions.md](transitions.md) | `ITransitionService`, `ITrapFocusService`, `IStorageService`, `setState()` |

## When to use what

| You want to… | Use |
|---|---|
| Open a dialog with the HTML of the server | `blak-dialog-trigger` on the button, or `DialogAction.Open` with its `url` on `Channels.Dialog` |
| Close the dialog after a form posted in it | the answer of the server: `{ action: 'close', toast: … }` |
| Refresh a part of the page | `<blak-ajaxify id="…" url="…">` around it, `AjaxifyAction.Refresh` with its id |
| Post a row of a list without leaving the page | `blak-ajaxify-trigger` on the row, the server answers `{ element, toast, ajaxify }` |
| Show a toast from the server | `blak-toast` in the page, or `toast` in the answer of a dialog or a trigger |
| Show a toast from TypeScript | `ToasterAction.Add` on `Channels.Toaster` |
| Know a dialog is closed | `DialogStatus.Closed` with its id on `Channels.DialogStatus` |
| Focus the first field in error | `blak-first-error` on the form, `FormAction.FirstError` on `Channels.Form` |
| The same behavior in a SPA | an element of the application extending the abstract component |

## Conventions

- **The markup is the server's.** The kit adds no element of its own to the page, no class that is not written in the
  markup, no text: the look, the texts and the icons are the widgets'.
- **A state is a pair of class lists.** `data-<name>-show` and `data-<name>-hide`: setting a state removes the classes
  of the other one and adds its own. An element that must leave the layout also carries the `hidden` attribute.
- **One channel to command, one to tell.** A component listens to its command channel and never publishes on it; it
  alone publishes on its status channel.
- **No id means every one.** A message without id — missing, `null` or empty — reaches every component of its channel.
- **A transition ends the change.** What follows a transition (removing an element, `hidden`, the status `Closed`)
  waits for its `transitionend`.
