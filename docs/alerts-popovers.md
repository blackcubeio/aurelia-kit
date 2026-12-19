# Alerts and popovers

## `blak-alert`

A dismissible alert, rendered by `Bleet::alert()->content('…')->dismissible()->render()`:

```html
<div blak-alert class="border-l-4 p-4 transition-all duration-300 opacity-100 …"
     data-alert-show="opacity-100"
     data-alert-hide="opacity-0">
    …
    <button type="button" data-alert="close">…</button>
</div>
```

A click on `[data-alert=close]` sets the height of the alert to the height of its content, then to `0` with its hide
classes; once the transition has ended, the alert gets `hidden` and is removed. An alert without close button stays.

## `blak-popover`

A floating label placed next to what opened it. The value of the attribute is its id; the element is `fixed`:

```html
<div blak-popover="list-popover-edit"
     class="fixed z-50 hidden … pointer-events-none whitespace-nowrap"
     data-popover-show="block"
     data-popover-hide="hidden">Edit</div>
```

- `PopoverAction.Open`, `Close`, `Toggle` on `Channels.Popover`, for its id.
- Open sets its show classes; with a `rect`, it is placed 10 px above it and centred on it — below it when there is no
  room above —, kept 4 px inside the window. Without `rect`, it keeps its place.
- Close sets its hide classes.
- The popover has no transition: `PopoverStatus.Opening` and `Opened`, `Closing` and `Closed` come around the swap of
  its classes, on `Channels.PopoverStatus`, with its id.
- It is shown and hidden by its classes, never by the `hidden` attribute: it is measured with `style.display = 'block'`,
  which `hidden` would defeat.

```typescript
interface IPopover {
    action: PopoverAction;   // Open, Close, Toggle
    id?: string;
    rect?: DOMRect;          // where to place it
}
```

## `blak-popover-trigger`

```html
<a href="…" blak-popover-trigger="list-popover-edit">…</a>
```

`mouseenter` publishes `PopoverAction.Open` with the rectangle of the element, `mouseleave` publishes
`PopoverAction.Close`. Options: `id`, `absolute` (`true` by default; `false` sends no rectangle):

```html
<a href="…" blak-popover-trigger="id: list-popover-edit; absolute.bind: false">…</a>
```
