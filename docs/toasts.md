# Toasts

## `blak-toaster`

The container of the toasts. One per page, rendered by `Bleet::toaster()->render()`; it listens to
`Channels.Toaster`.

```html
<div blak-toaster popover="manual"
     class="fixed inset-auto top-4 right-0 z-70 m-0 p-0 pr-4 border-0 bg-transparent overflow-visible flex flex-col gap-4 pointer-events-none">

    <!-- one template per level: info, success, warning, danger -->
    <template data-toaster="success">
        <div class="… translate-x-full opacity-0 transition-all duration-500"
             data-toaster-show="translate-x-0 opacity-100"
             data-toaster-hide="translate-x-full opacity-0">
            <div data-toaster="icon"></div>
            <p data-toaster="title"></p>
            <div data-toaster="content"></div>
            <button type="button" data-toaster="close">…</button>
        </div>
    </template>

    <!-- one template per icon: icon-information-circle, icon-check-circle, icon-exclamation-triangle, icon-x-circle -->
    <template data-toaster="icon-check-circle"><svg>…</svg></template>
</div>
```

| Markup | Meaning |
|---|---|
| `template[data-toaster=<level>]` | the toast of a level; a level without template is logged and the toast dropped |
| `template[data-toaster=icon-<icon>]` | an icon, cloned into `[data-toaster=icon]` |
| `[data-toaster=title]` | the title, as text; removed when the toast has none |
| `[data-toaster=content]` | the content, as HTML |
| `[data-toaster=close]` | closes the toast |

The container is a manual popover (`popover="manual"`): it is shown again on each toast, so that the toasts pass over a
dialog opened by `showModal()` (the top layer), and hidden once the last toast is gone. Its classes undo the box a
browser gives a popover (`inset`, `margin`, `padding`, `border`, `background`, `overflow`).

### Adding a toast

```typescript
resolve(IEventAggregator).publish(Channels.Toaster, <IToaster>{
    action: ToasterAction.Add,
    toast: {
        level: UiLevel.Success,
        icon: UiToastIcon.Success,
        title: 'Saved',
        content: 'The page has been saved.',
        duration: 5000,
    },
});
```

- The toast of the level is cloned, its icon put in place, its title and its content filled; it is appended to the
  container, then its show classes are set. `ToasterStatus.Added` with the id of the toast on
  `Channels.ToasterStatus`.
- With a `duration`, it closes itself after that many milliseconds; `0` keeps it until it is closed.
- A toast whose id is already shown is ignored.

### Closing a toast

Its close button, the end of its `duration`, or `ToasterAction.Remove` with its id:

```typescript
resolve(IEventAggregator).publish(Channels.Toaster, <IToaster>{ action: ToasterAction.Remove, toast: { id: 'saved' } });
```

The hide classes are set; once the transition has ended the toast is removed and `ToasterStatus.Removed` published.

### `IToast`

```typescript
interface IToast {
    id?: string;                 // generated when absent
    level: UiLevel;              // Info, Success, Warning, Danger — Info when absent
    icon?: UiToastIcon;          // Info when absent
    title?: string;              // text
    content: string;             // HTML
    duration?: number;           // milliseconds; 0 or absent: stays until closed
    reload?: boolean | number;   // reloads the page
}
```

A value missing, `null` or empty takes its default. `UiLevel` says what the toast says, never how it looks: the markup
of each level gives its look.

`reload` reloads the page whatever `duration` says — closing a toast and reloading the page are two things:

| `reload` | The page reloads |
|---|---|
| `false`, `0`, absent | never |
| `true` | once the toast is closed; after 5 000 ms when it is still there |
| a number | after that many milliseconds, the toast closed or not |

## `blak-toast`

Publishes one toast when the page has loaded. Rendered by `Bleet::toast()->…->render()` as a hidden element:

```html
<div hidden blak-toast="level: success; icon: check-circle; title: Saved; content: Done; duration: 3000"></div>
```

Options: `id`, `level`, `icon`, `title`, `content`, `duration`, `reload` — as `IToast`. `reload` is a boolean or a
number, so it is bound — written as text, `true` or `2000` reloads nothing:

```html
<div hidden blak-toast="level: success; content: Done; duration: 3000; reload.bind: true"></div>
<div hidden blak-toast="level: success; content: Done; reload.bind: 2000"></div>
```

## `blak-toaster-trigger`

Publishes one toast on a click. Rendered by `Bleet::toast()->…->trigger()` as attributes of another element:

```html
<button type="button" blak-toaster-trigger="level: success; content: Saved.">Save</button>
```

Options: those of `blak-toast`.

## In a SPA

The toasts are rendered by an element of the application that extends `AbstractToaster`: the same channel, the same
payload, the same state classes. See [abstract-components.md](abstract-components.md).
