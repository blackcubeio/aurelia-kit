# Forms

## `blak-password`

A password field with a show / hide button, rendered by `Bleet::input($model, 'password')->password()->showable()`:

```html
<div blak-password class="relative …">
    <input type="password" …>
    <button type="button" data-password="toggle">
        <span data-password="icon-hidden" data-password-show data-password-hide="hidden">…</span>
        <span data-password="icon-visible" data-password-show data-password-hide="hidden" class="hidden">…</span>
    </button>
</div>
```

A click on `[data-password=toggle]` switches the field between `password` and `text`, and sets the show or hide
classes of the two icons: `icon-visible` shown while the password can be read.

## `blak-dropdown`

Every select of Bleet, rendered by `Bleet::select($model, 'country')->optionsData([…])`; `->searchable()`,
`->multiple()` and `->withTags()` add the search, the multiple choice and the tags. The native `<select>` stays the
holder of the value: it is what the form posts.

```html
<div blak-dropdown class="relative">
    <select name="…" class="sr-only" aria-hidden="true" tabindex="-1">…</select>
    <button type="button" aria-haspopup="listbox" aria-expanded="false">
        <span data-dropdown="value"></span>
    </button>
    <div data-dropdown="items" tabindex="-1" hidden>
        <input data-dropdown="search">
        <div data-dropdown="items-container"></div>
        <p data-dropdown="empty" hidden>No result</p>
        <template data-dropdown="item-template">
            <button type="button" data-value
                    data-dropdown-show="… selected classes"
                    data-dropdown-hide="… unselected classes"
                    data-dropdown-disabled="opacity-50 cursor-not-allowed">
                <span data-dropdown="item-text"></span>
                <span data-dropdown="item-check" data-dropdown-show="" data-dropdown-hide="hidden">…</span>
            </button>
        </template>
        <template data-dropdown="group-template">
            <div data-dropdown="group" role="presentation"><span data-dropdown="group-label"></span></div>
        </template>
    </div>
</div>
```

| Markup | Meaning |
|---|---|
| `<select>` | the value; its options and `<optgroup>` give the items; required |
| the first `<button>` | opens the panel; required |
| `[data-dropdown=value]` in the button | the option chosen, without tags |
| `[data-dropdown=tags]` in the button | the tags of the options chosen (`->withTags()`), `[data-dropdown=placeholder]` shown while none is |
| `[data-dropdown=items]` | the panel (`hidden`); required |
| `[data-dropdown=items-container]` | where the items are appended |
| `<template data-dropdown="item-template">` | an item: an element `data-value`, its `[data-dropdown=item-text]`, its `[data-dropdown=item-check]`; required |
| `<template data-dropdown="group-template">` | the label of an `<optgroup>`: `[data-dropdown=group]`, `[data-dropdown=group-label]` |
| `<template data-dropdown="tag-template">` | a tag: an element `data-tag-value`, its `[data-dropdown=tag-text]`, a `[data-dropdown=tag-remove]` |
| `[data-dropdown=search]` | the search field (`->searchable()`) |
| `[data-dropdown=empty]` | the text shown when a search matches nothing |
| `data-dropdown-disabled` on the item | the classes of an item whose option is disabled |
| `<template data-dropdown="count">` | the text of the button when several options are chosen without tags, `{count}` their number; without it, the number alone |

The attribute throws when a required piece is missing: the select, the button, the panel, the item template, and
either `[data-dropdown=value]` or `[data-dropdown=tags]`.

Behavior:

- An item is cloned for each option, a group label for each `<optgroup>` that has options; the panel is built again
  when the options of the select change, inside an `<optgroup>` too.
- The items chosen and their check get their show classes, the others their hide classes; `aria-selected` follows.
- The button opens the panel (`aria-expanded`, `hidden` removed) and traps the focus in it: on the search field, else
  on the item chosen. The panel comes into view, then the item chosen — `nearest`: the page does not move. Escape and a
  click outside close it; every closing sets `aria-expanded` back to `false`, which a `<blak-dialog>` holding the
  dropdown reads on Escape. The panel does not open while the select is disabled.
- A choice sets the option of the select and dispatches a bubbling `change` on it. Single: the panel closes. Multiple:
  the option is toggled, the panel stays open.
- A disabled `<option>` gives an item shown but never chosen: `disabled`, `aria-disabled`, its
  `data-dropdown-disabled` classes.
- The search filters the items on their text (`hidden`), hides the groups left without item, shows
  `[data-dropdown=empty]` when nothing matches; closing the panel empties it.
- A value set on the select by the page shows as soon as a `change` is dispatched on it.
- Without tags, the button shows the option of value `''` when none is chosen, the option chosen, or the `count` text.

In a SPA, the dropdown is an element of the application that extends `AbstractDropdown`. See
[abstract-components.md](abstract-components.md).

## `blak-focus`

An element that takes the focus as it appears — a field or a message shown later (a condition of the page, a fragment
loaded by ajaxify):

```html
<input blak-focus …>
```

Attached, it is focused on the next frame; the browser brings it into view.

## `blak-first-error`

A form whose first field in error takes the focus when the page says it was refused (a SPA that checks its form before
posting it):

```html
<form blak-first-error="account" submit.trigger="onSubmit($event)" novalidate>
    <input aria-invalid.bind="…" …>
</form>
```

```typescript
resolve(IEventAggregator).publish(Channels.Form, <IForm>{ action: FormAction.FirstError, id: 'account' });
```

The form of that id — every form, without id — focuses its first `[aria-invalid=true]` on the next frame, once the
marks of the fields are rendered. A form without a field in error does nothing.

## The upload channel

`Channels.Upload` carries `IUpload` for the upload bridges (`@blackcube/aurelia-bridge-resumablejs`):
`UploadAction.Reset` empties the upload of that id — every upload, without id.

```typescript
resolve(IEventAggregator).publish(Channels.Upload, <IUpload>{ action: UploadAction.Reset, id: 'document-file' });
```
