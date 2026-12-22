# aurelia-kit — Channels

Files: `src/enums/event-aggregator.ts`, `src/interfaces/event-aggregator.ts`, `src/interfaces/dialog.ts`,
`src/utils/targeting.ts`.

## Targeting

`isTargeted(messageId, ownId)`: true when `messageId` is `undefined`, `null`, `''` or equal to `ownId`
(`src/utils/targeting.ts:5-8`). Used by every component that has an id: overlay, dialog, menu, profile, popover,
badge, ajaxify, first-error.

## Table

| Command | Value | Payload | Actions | Status channel | Statuses |
|---|---|---|---|---|---|
| `Overlay` | `blak:overlay` | `IOverlay { action, id? }` | `open`, `close`, `toggle` | `OverlayStatus` | `opening`, `opened`, `closing`, `closed` |
| `Dialog` | `blak:dialog` | `IDialog { action, id?, url?, title?, content? }` | `open`, `close`, `toggle` | `DialogStatus` | same four |
| `Menu` | `blak:menu` | `IMenu { action, id? }` | `open`, `close`, `toggle` | `MenuStatus` | same four |
| `Profile` | `blak:profile` | `IProfile { action, id? }` | `open`, `close`, `toggle` | `ProfileStatus` | same four |
| `Popover` | `blak:popover` | `IPopover { action, id?, rect? }` | `open`, `close`, `toggle` | `PopoverStatus` | same four |
| `Toaster` | `blak:toaster` | `IToaster { action, toast? }` | `add`, `remove` | `ToasterStatus` | `added`, `removed` |
| `Badge` | `blak:badge` | `IBadge { action, id? }` | `remove` | `BadgeStatus` | `removed` |
| `Ajaxify` | `blak:ajaxify` | `IAjaxify { action, id?, url?, method?, body? }` | `refresh`, `run` | — | |
| `Form` | `blak:form` | `IForm { action, id? }` | `firstError` | — | |
| `Upload` | `blak:upload` | `IUpload { action, id? }` | `reset` | — | |

Status payloads: `{ status, id? }`; the id is the component's (the toast's for `ToasterStatus`).

## Publishers and subscribers

| Component | Subscribes | Publishes | Ref |
|---|---|---|---|
| `blak-overlay` | `Overlay` | `OverlayStatus` (its click: `close()`, nothing on `Overlay`) | `src/attributes/overlay.ts:32`, `:95-99` |
| `AbstractDialog` / `<blak-dialog>` | `Dialog` | `DialogStatus`; `Overlay` open/close (no id); `Toaster` add (answer toast, errors); `Ajaxify` (answer) | `src/abstracts/components/abstract-dialog.ts:34`, `:55-86`; `src/components/blak-dialog.ts:125-151` |
| `blak-dialog-trigger` | — | `Dialog` `{ toggle, id, url }` | `src/attributes/dialog-trigger.ts:44-53` |
| `blak-menu` | `Menu`, `OverlayStatus` (`closing` → close without closing the overlay again) | `MenuStatus`; `Overlay` open/close | `src/attributes/menu.ts:53-54`, `:248-255` |
| `blak-burger` | — | `Menu` `{ open }` (no id) | `src/attributes/burger.ts:33-37` |
| `blak-profile` | `Profile` | `ProfileStatus` | `src/attributes/profile.ts:45`, `:121-134` |
| `blak-popover` | `Popover` | `PopoverStatus` (four at once, no transition) | `src/attributes/popover.ts:72-102` |
| `blak-popover-trigger` | — | `Popover` open (with `rect` when `absolute`), close | `src/attributes/popover-trigger.ts:34-47` |
| `blak-toaster` / `AbstractToaster` | `Toaster` | `ToasterStatus` | `src/attributes/toaster.ts:63-76` |
| `blak-toast` | — | `Toaster` add, once attached (after `DOMContentLoaded`, in a queued task) | `src/attributes/toast.ts:26-54` |
| `blak-toaster-trigger` | — | `Toaster` add on click | `src/attributes/toaster-trigger.ts:43-58` |
| `blak-badge` | `Badge` (`remove`) | `BadgeStatus` `removed` | `src/attributes/badge.ts:45-62` |
| `<blak-ajaxify>` | `Ajaxify` | — | `src/components/blak-ajaxify.ts:49-61` |
| `blak-ajaxify-trigger` | — | `Ajaxify` (publishOnly; answer `ajaxify`), `Toaster` (answer `toast`, error) | `src/attributes/ajaxify-trigger.ts:105-110`, `:139-154`; `src/utils/response.ts:18-29` |
| `blak-first-error` | `Form` | — | `src/attributes/first-error.ts:37-48` |
| bridges (`aurelia-bridge-resumablejs`) | `Upload` | — | |

## Rules

- A component never publishes on its own command channel (tested: `test/channels.spec.ts:155`).
- `Toggle` decides on the component's own state (`isOpen`, `hidden`, `dialogElement.open`).
- `Dialog` `Open` on an open dialog renews `title` only; `Open` while closing cancels the closing (`src/abstracts/components/abstract-dialog.ts:88-106`).
- `Profile` `Open` when open / `Close` when closed: nothing (`src/attributes/profile.ts:125-128`).
- `Toaster` `add` with the id of a toast shown: ignored; `remove` needs `toast.id` non empty (`src/attributes/toaster.ts:65-75`).
- The `Badge` is removed with its subscription: a later `remove` does not announce it again (`src/attributes/badge.ts:55-62`).
