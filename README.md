# @blackcube/aurelia-kit

The behavior of the Bleet widgets in an Aurelia 2 application: custom attributes and two custom elements that read the
markup rendered by the PHP widgets (`blackcube/bleet`) — dialogs, ajaxify zones, toasts, menus, dropdowns, tabs — and
talk through **channels** of the event aggregator. For a SPA, abstract components give the same behavior without
markup.

The kit holds behavior only: no CSS, no texts. The look is the Tailwind classes written in the markup, swapped by the
kit between a shown and a hidden state. The HTTP layer is `@blackcube/aurelia-api`.

Documentation: [docs/](docs/index.md) for developers, [llm-doc/](llm-doc/index.md) for LLMs — both shipped in the
package.

## Installation

```bash
npm install @blackcube/aurelia-kit @blackcube/aurelia-api
```

Peer dependencies: `aurelia` `^2.0.0-rc.2`, `@blackcube/aurelia-api` `^1.0.0`. ESM only.

## Configuration

Register `BlakConfiguration` once, then enhance the page rendered by the server:

```typescript
import Aurelia from 'aurelia';
import { BlakConfiguration } from '@blackcube/aurelia-kit';

const au = new Aurelia();
au.register(BlakConfiguration);
au.enhance({ host: document.body, component: {} });
```

`BlakConfiguration.customize(callback)` takes the configuration callback of `@blackcube/aurelia-api` (transports, CSRF,
codecs). See [docs/installation.md](docs/installation.md).

## Markup

The attributes only read the markup; three conventions, scoped by the name of the attribute (`toaster` for
`blak-toaster`):

| Markup | Meaning |
|---|---|
| `<template data-toaster="name">` | a piece of markup the attribute clones |
| `data-toaster="name"` on an element | a place the attribute fills or listens to |
| `data-toaster-show="…"` / `data-toaster-hide="…"` | the classes of the shown and hidden states, swapped by the attribute |

See [docs/markup.md](docs/markup.md).

## Channels

The components talk through `IEventAggregator`: a command channel the component listens to (`Channels.Dialog`), a
status channel it alone publishes on (`Channels.DialogStatus`). A message without id reaches every component of its
channel, a message with an id the one that has it.

```typescript
resolve(IEventAggregator).publish(Channels.Dialog, <IDialog>{ action: DialogAction.Open, id: 'editUser', url: '/users/42/edit' });
resolve(IEventAggregator).publish(Channels.Toaster, <IToaster>{ action: ToasterAction.Add, toast: { level: UiLevel.Success, content: 'Saved.' } });
```

See [docs/channels.md](docs/channels.md).

## Components

| Component | Does | Doc |
|---|---|---|
| `blak-overlay`, `<blak-dialog>`, `blak-dialog-trigger` | the backdrop; the modal and the drawer, their HTML loaded from the server, their forms posted | [overlay-dialog.md](docs/overlay-dialog.md) |
| `<blak-ajaxify>`, `blak-ajaxify-trigger` | a zone of the page fetched again; an element that posts its fields and applies the answer | [ajaxify.md](docs/ajaxify.md) |
| `blak-toaster`, `blak-toast`, `blak-toaster-trigger` | the toasts | [toasts.md](docs/toasts.md) |
| `blak-alert`, `blak-popover`, `blak-popover-trigger` | a dismissible alert; a floating label | [alerts-popovers.md](docs/alerts-popovers.md) |
| `blak-menu`, `blak-burger`, `blak-profile`, `blak-tabs`, `blak-badge`, `blak-pager` | the navigation | [navigation.md](docs/navigation.md) |
| `blak-password`, `blak-dropdown`, `blak-focus`, `blak-first-error` | the forms | [forms.md](docs/forms.md) |
| `AbstractDialog`, `AbstractToaster`, `AbstractDropdown`, `AbstractPager` | the same, without markup, for a SPA | [abstract-components.md](docs/abstract-components.md) |

## Related packages

| Package | |
|---|---|
| [`blackcube/bleet`](https://packagist.org/packages/blackcube/bleet) ([GitHub](https://github.com/blackcubeio/bleet)) | PHP: the widgets that render the markup the kit reads |

## Tests

`npm test`: Vitest in Chromium (Playwright), the markup enhanced as an application enhances it, real transitions, a
PHP server (`test/server-php`) for the requests. Needs `php`.

## License

BSD-3-Clause, see [LICENSE.md](LICENSE.md).
