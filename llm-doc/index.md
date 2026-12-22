# @blackcube/aurelia-kit — LLM index

**Role:** the behavior of the Bleet widgets in an Aurelia 2 application. The server renders the markup (PHP widgets of
`blackcube/bleet`); custom attributes and elements `blak-*` read it — places `data-<name>="…"`, templates
`<template data-<name>="…">`, state classes `data-<name>-show` / `data-<name>-hide` — and talk through CHANNELS of
`IEventAggregator`. For a SPA, abstract components give the same behavior without markup. The kit adds no markup, no
class, no text of its own.

## Package card

| | |
|---|---|
| Package | `@blackcube/aurelia-kit` |
| Entry | the package root only; ES module only (`dist/index.es.js`); 55 runtime exports (`src/index.ts:87-142`, `:210`), 25 type exports (`:145-171`) |
| Configuration | `BlakConfiguration` / `.customize(cb)`: registers `ApiConfiguration` of `@blackcube/aurelia-api` (with `cb`), then the 21 components of `DefaultComponents` (`src/index.ts:172-210`) |
| Attributes | `blak-overlay`, `blak-dialog-trigger`, `blak-ajaxify-trigger`, `blak-toaster`, `blak-toast`, `blak-toaster-trigger`, `blak-alert`, `blak-popover`, `blak-popover-trigger`, `blak-menu`, `blak-burger`, `blak-profile`, `blak-tabs`, `blak-badge`, `blak-pager`, `blak-password`, `blak-dropdown`, `blak-focus`, `blak-first-error` (`src/attributes/`) |
| Elements | `<blak-dialog>` (`src/components/blak-dialog.ts`, `.html`), `<blak-ajaxify>` (`src/components/blak-ajaxify.ts`) |
| Abstract | `AbstractDialog`, `AbstractToaster`, `AbstractDropdown<T>`, `AbstractPager` + `PagerEvent` (`src/abstracts/components/`); not registered |
| Services | `ITransitionService` (singleton), `ITrapFocusService` (transient), `IStorageService` (singleton) (`src/services/`) |
| Helpers | `setState(element, name, 'show' \| 'hide', source?)` (`src/utils/state-classes.ts:8-13`); `publishToastAndAjaxify(ea, response)` + `IToastAjaxify` (`src/utils/response.ts:8-29`) |
| Enums | `Channels`, the actions and statuses of each channel, `UiLevel`, `UiToastIcon`, `UiIcon`, `DialogResponseAction`, `AjaxifyTriggerMode` (`src/enums/event-aggregator.ts`) |
| Not exported | `IAjaxifyResponse`, `IToastWithDefaults`, `buildToast`, `isTargeted`, `raisePopover`, `lowerPopover`, `TransitionCallback`, the classes behind the services |
| Requires | peers `aurelia` `^2.0.0-rc.2`, `@blackcube/aurelia-api` `^2.0.0` |
| Server side | `blackcube/bleet` (Packagist): the widgets that render the markup |
| License | BSD-3-Clause |

## Rules

- The markup is the server's: the kit reads it, never writes markup, classes or texts of its own. A look → the classes of the markup; a text → an option of the widget (`load-error`, `error-content`…).
- A state = two class lists: `setState` removes `data-<name>-<other>` and adds `data-<name>-<state>`; an absent or empty attribute is no class (`src/utils/state-classes.ts:15-24`).
- Leave the layout → the `hidden` attribute, set by the kit: removed BEFORE the show classes (next frame), set AFTER the hide transition. Exception: `blak-popover` (classes only, measured with `style.display`).
- Channels: a command channel the component listens to and never publishes on; a status channel it alone publishes on, with its id. A message without id (missing, `null`, `''`) reaches every component of the channel (`src/utils/targeting.ts:5-8`). The toaster command has no id: one toaster per page.
- Opening things: `Opening`/`Closing` when the classes change, `Opened`/`Closed` after the transition (`ITransitionService`).
- Options of an attribute: Aurelia multi-binding (`blak-x="a: 1; b: c"`); the plain value is the `id` (`defaultProperty`), except `blak-ajaxify-trigger` (`url`). A boolean or a number → `.bind` (`reload.bind: true`).
- Requests (`<blak-dialog>`, `<blak-ajaxify>`, `blak-ajaxify-trigger`) go through `IApiService` of `@blackcube/aurelia-api`: codecs, CSRF. Enhance mode: no HTTP `baseUrl` — a form `action` is absolute, the prefix breaks it.
- SPA: extend the abstract class, register the element; state classes and `popover` on the root `<template>` (carried to the host); call `super` in an overridden `attached()` / `detaching()`.

## Parts

| File | Content | Read when |
|---|---|---|
| `markup.md` | Places, templates, state classes, `hidden`, options. | before writing or reading the markup of a widget |
| `channels.md` | Every channel, payload, action, status; who publishes what. | before publishing or subscribing |
| `overlay-dialog.md` | `blak-overlay`, `<blak-dialog>`, `blak-dialog-trigger`, `IDialogResponse`. | before a dialog or a server answer to it |
| `ajaxify.md` | `<blak-ajaxify>`, `blak-ajaxify-trigger`, `IAjaxifyResponse`, `publishToastAndAjaxify()`. | before refreshing a zone or posting a row |
| `toasts.md` | `blak-toaster`, `blak-toast`, `blak-toaster-trigger`, `IToast`, reload. | before a toast |
| `alerts-popovers.md` | `blak-alert`, `blak-popover`, `blak-popover-trigger`. | |
| `navigation.md` | `blak-menu`, `blak-burger`, `blak-profile`, `blak-tabs`, `blak-badge`, `blak-pager`. | |
| `forms.md` | `blak-password`, `blak-dropdown`, `blak-focus`, `blak-first-error`, `Channels.Upload`. | before a form |
| `abstract-components.md` | `AbstractDialog`, `AbstractToaster`, `AbstractDropdown`, `AbstractPager`. | before a SPA component |
| `transitions.md` | `ITransitionService`, `ITrapFocusService`, `IStorageService`. | before a bridge or a custom element |
| `integration.md` | Installation, configuration, bridges, build, tests. | before plugging the package in |
| `extension.md` | Overridable points, what does not extend. | before extending |
