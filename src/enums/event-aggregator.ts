export enum Channels {
    Overlay = 'blak:overlay',
    OverlayStatus = 'blak:overlay:status',
    Dialog = 'blak:dialog',
    DialogStatus = 'blak:dialog:status',
    Toaster = 'blak:toaster',
    ToasterStatus = 'blak:toaster:status',
    Menu = 'blak:menu',
    MenuStatus = 'blak:menu:status',
    Badge = 'blak:badge',
    BadgeStatus = 'blak:badge:status',
    Profile = 'blak:profile',
    ProfileStatus = 'blak:profile:status',
    Ajaxify = 'blak:ajaxify',
    Popover = 'blak:popover',
    PopoverStatus = 'blak:popover:status',
    Upload = 'blak:upload',
    Form = 'blak:form',
}
/**
 * Upload actions, handled by the upload bridges (@blackcube/aurelia-bridge-resumablejs)
 */
export enum UploadAction {
    Reset = 'reset',
}
/**
 * Form actions, handled by blak-first-error: FirstError focuses the first field in error of the form
 */
export enum FormAction {
    FirstError = 'firstError',
}
export enum OverlayAction {
    Open = 'open',
    Close = 'close',
    Toggle = 'toggle',
}
export enum OverlayStatus {
    Opening = 'opening',
    Closing = 'closing',
    Opened = 'opened',
    Closed = 'closed',
}
export enum ProfileAction {
    Open = 'open',
    Close = 'close',
    Toggle = 'toggle',
}
export enum ProfileStatus {
    Opening = 'opening',
    Closing = 'closing',
    Opened = 'opened',
    Closed = 'closed',
}
export enum DialogAction {
    Open = 'open',
    Close = 'close',
    Toggle = 'toggle',
}
export enum DialogStatus {
    Opening = 'opening',
    Closing = 'closing',
    Opened = 'opened',
    Closed = 'closed',
}

export enum AjaxifyAction {
    Refresh = 'refresh',
    Run = 'run',
}
export enum AjaxifyTriggerMode {
    Classic = 'classic',
    PublishOnly = 'publishOnly',
}
export enum ToasterAction {
    Add = 'add',
    Remove = 'remove',
}
export enum ToasterStatus {
    Added = 'added',
    Removed = 'removed',
}

export enum MenuAction {
    Open = 'open',
    Close = 'close',
    Toggle = 'toggle',
}
export enum BadgeAction {
    Remove = 'remove',
}
export enum BadgeStatus {
    Removed = 'removed',
}
export enum MenuStatus {
    Opening = 'opening',
    Closing = 'closing',
    Opened = 'opened',
    Closed = 'closed',
}

export enum PopoverAction {
    Open = 'open',
    Close = 'close',
    Toggle = 'toggle',
}
export enum PopoverStatus {
    Opening = 'opening',
    Closing = 'closing',
    Opened = 'opened',
    Closed = 'closed',
}

/**
 * Level of a toast: what it says, never how it looks — the markup gives the look of each level
 */
export enum UiLevel {
    Info = 'info',
    Success = 'success',
    Warning = 'warning',
    Danger = 'danger',
}
export enum UiToastIcon {
    Info = 'information-circle',
    Success = 'check-circle',
    Warning = 'exclamation-triangle',
    Danger = 'x-circle',
}

/**
 * Icons for toasts and dialogs
 * Double alias: short (Info) and long (InformationCircle) → same value
 */
export enum UiIcon {
    Info = 'information-circle',
    Success = 'check-circle',
    Warning = 'exclamation-triangle',
    Danger = 'x-circle',

    InformationCircle = 'information-circle',
    CheckCircle = 'check-circle',
    ExclamationTriangle = 'exclamation-triangle',
    XCircle = 'x-circle',
}

/**
 * Primary actions of a dialog response (mutually exclusive)
 */
export enum DialogResponseAction {
    Keep = 'keep',
    Close = 'close',
    RefreshAndClose = 'refreshAndClose',
}