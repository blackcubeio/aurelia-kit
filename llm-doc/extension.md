# aurelia-kit — Extension

## Extension points

| Where | Member | Use |
|---|---|---|
| markup | `data-<name>-show` / `-hide`, templates, places | every look, text and icon; the kit reads them |
| channels | `IEventAggregator.publish(Channels.X, …)` | command any component from a page or a bridge |
| | `subscribe(Channels.XStatus, …)` | follow what opened, closed, was added or removed |
| SPA | `AbstractDialog`, `AbstractToaster`, `AbstractDropdown<T>`, `AbstractPager` | the behavior under the application's template |
| | protected `show(data)`, `close()`, `clear()` (dialog); `refreshed()` (pager) | an opening, a closing, what is cleared; what follows a computation |
| server answers | `IDialogResponse`, `IAjaxifyResponse` (`element`, `toast`, `ajaxify`) | what a dialog or a trigger does after a request |
| | `publishToastAndAjaxify(ea, response)`, `IToastAjaxify` | an attribute of the application that calls the server applies the toast and the ajaxify of its answer as the dialog and the trigger do |
| services | `ITransitionService`, `ITrapFocusService`, `IStorageService`, `setState` | a bridge or an element of the application with the same transitions, focus, storage |
| | `ITransitionService.securityTimeout`, `ITrapFocusService.focusableElementsQuerySelector` | public fields |
| HTTP | the options and codecs of `@blackcube/aurelia-api` through `BlakConfiguration.customize()` | transports, CSRF, headers |

## Not extensible

| Element | Reason |
|---|---|
| the attributes and `<blak-dialog>`, `<blak-ajaxify>` | their handlers are private; replace by an element extending the abstract class |
| the list of registered components | `DefaultComponents` is a constant of `src/index.ts`; register an element of your own next to `BlakConfiguration` |
| the channel names | `Channels` is an enum (`blak:*`) |
| the toast defaults, `reloadSecurity` (5000 ms) | private / module functions |
| the popover placement (10 px, 4 px margins) | private `positionAt` |
| the storage key of the menu lists | `toggle-list-<ID>` |
| the event of a pager | `PagerEvent.Change` = `blak-page` |
| `IAjaxifyResponse`, `IToastWithDefaults` | not exported |
