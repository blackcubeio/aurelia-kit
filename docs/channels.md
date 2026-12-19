# Channels

The components talk through the event aggregator of Aurelia (`IEventAggregator`). A page, a bridge or another
component publishes on a channel; the components of that channel answer.

```typescript
import { IEventAggregator, resolve } from 'aurelia';
import { Channels, DialogAction, type IDialog } from '@blackcube/aurelia-kit';

resolve(IEventAggregator).publish(Channels.Dialog, <IDialog>{ action: DialogAction.Open, id: 'editUser', url: '/users/42/edit' });
```

## The rule

- **A command channel** (`Channels.Dialog`): the component listens to it and never publishes on it.
- **A status channel** (`Channels.DialogStatus`): the component alone publishes on it, with its id.
- **Every payload has an id.** A message without id — missing, `null` or empty — reaches every component of the
  channel; a message with an id reaches the component that has it.
- **What opens has four statuses**: `Opening`, `Opened`, `Closing`, `Closed`. `Opening` and `Closing` come when the
  classes change, `Opened` and `Closed` once the transition has ended.

```typescript
resolve(IEventAggregator).subscribe(Channels.DialogStatus, (status: IDialogStatus) => {
    if (status.status === DialogStatus.Closed && status.id === 'editUser') {
        // the dialog is closed: the route can be left
    }
});
```

## The channels

| Command channel | Payload | Actions | Status channel | Statuses |
|---|---|---|---|---|
| `Channels.Overlay` (`blak:overlay`) | `IOverlay` | `OverlayAction.Open`, `Close`, `Toggle` | `Channels.OverlayStatus` | `OverlayStatus.Opening`, `Opened`, `Closing`, `Closed` |
| `Channels.Dialog` (`blak:dialog`) | `IDialog` | `DialogAction.Open`, `Close`, `Toggle` | `Channels.DialogStatus` | `DialogStatus.*` |
| `Channels.Menu` (`blak:menu`) | `IMenu` | `MenuAction.Open`, `Close`, `Toggle` | `Channels.MenuStatus` | `MenuStatus.*` |
| `Channels.Profile` (`blak:profile`) | `IProfile` | `ProfileAction.Open`, `Close`, `Toggle` | `Channels.ProfileStatus` | `ProfileStatus.*` |
| `Channels.Popover` (`blak:popover`) | `IPopover` | `PopoverAction.Open`, `Close`, `Toggle` | `Channels.PopoverStatus` | `PopoverStatus.*` |
| `Channels.Toaster` (`blak:toaster`) | `IToaster` | `ToasterAction.Add`, `Remove` | `Channels.ToasterStatus` | `ToasterStatus.Added`, `Removed` |
| `Channels.Badge` (`blak:badge`) | `IBadge` | `BadgeAction.Remove` | `Channels.BadgeStatus` | `BadgeStatus.Removed` |
| `Channels.Ajaxify` (`blak:ajaxify`) | `IAjaxify` | `AjaxifyAction.Refresh`, `Run` | — | |
| `Channels.Form` (`blak:form`) | `IForm` | `FormAction.FirstError` | — | |
| `Channels.Upload` (`blak:upload`) | `IUpload` | `UploadAction.Reset` | — | |

Every status carries the id of the component that publishes it (`{ status, id }`); a toast's status carries the id of
the toast.

## The payloads

```typescript
interface IOverlay  { action: OverlayAction; id?: string; }
interface IDialog   { action: DialogAction; id?: string; url?: string; title?: string; content?: string; }
interface IMenu     { action: MenuAction; id?: string; }
interface IProfile  { action: ProfileAction; id?: string; }
interface IPopover  { action: PopoverAction; id?: string; rect?: DOMRect; }
interface IToaster  { action: ToasterAction; toast?: IToast; }
interface IBadge    { action: BadgeAction; id?: string; }
interface IAjaxify  { action: AjaxifyAction; id?: string; url?: string; method?: string; body?: FormData | object; }
interface IForm     { action: FormAction; id?: string; }
interface IUpload   { action: UploadAction; id?: string; }
```

The toaster is the one channel without id on its command: there is one toaster per page, and the id of
`ToasterAction.Remove` is the id of the toast (`{ action: Remove, toast: { id } }`).

## Who publishes what

| Component | Listens to | Publishes |
|---|---|---|
| `blak-overlay` | `Overlay` | `OverlayStatus` |
| `<blak-dialog>`, `AbstractDialog` | `Dialog` | `DialogStatus`; `Overlay` (open, close); `Toaster`, `Ajaxify` (the answer of the server) |
| `blak-dialog-trigger` | — | `Dialog` (`Toggle`) |
| `blak-menu` | `Menu`, `OverlayStatus` | `MenuStatus`; `Overlay` |
| `blak-burger` | — | `Menu` (`Open`) |
| `blak-profile` | `Profile` | `ProfileStatus` |
| `blak-popover` | `Popover` | `PopoverStatus` |
| `blak-popover-trigger` | — | `Popover` (`Open`, `Close`) |
| `blak-toaster`, `AbstractToaster` | `Toaster` | `ToasterStatus` |
| `blak-toast`, `blak-toaster-trigger` | — | `Toaster` (`Add`) |
| `blak-badge` | `Badge` | `BadgeStatus` |
| `<blak-ajaxify>` | `Ajaxify` | — |
| `blak-ajaxify-trigger` | — | `Ajaxify`, `Toaster` |
| `blak-first-error` | `Form` | — |
| the upload bridges | `Upload` | — |
