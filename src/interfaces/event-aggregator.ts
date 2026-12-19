import {
    UiLevel,
    DialogAction,
    OverlayAction,
    ToasterAction,
    UiToastIcon,
    MenuAction, OverlayStatus, ToasterStatus, MenuStatus, DialogStatus, BadgeAction, BadgeStatus, ProfileAction,
    ProfileStatus, AjaxifyAction, PopoverAction, PopoverStatus, UploadAction, FormAction
} from '../enums/event-aggregator';

export interface IOverlay {
    action: OverlayAction;
    id?: string;
}
export interface IOverlayStatus {
    status: OverlayStatus;
    id?: string;
}

export interface IDialog {
    action: DialogAction;
    id?: string;
    url?: string;
    title?: string;
    content?: string;
}
export interface IDialogStatus {
    status: DialogStatus;
    id?: string;
}

export interface IToaster {
    action: ToasterAction;
    toast?: IToast;
}
export interface IToasterStatus {
    status: ToasterStatus;
    id?: string;
}

export interface IToast {
    id?: string;
    icon?: UiToastIcon;
    level: UiLevel;
    title?: string;
    content: string;
    duration?: number;
    reload?: boolean | number;
}
export interface IMenuStatus {
    status: MenuStatus;
    id?: string;
}
export interface IMenu {
    action: MenuAction;
    id?: string;
}
export interface IBadge {
    action: BadgeAction;
    id?: string;
}
export interface IBadgeStatus {
    status: BadgeStatus;
    id?: string;
}
export interface IProfileStatus {
    status: ProfileStatus;
    id?: string;
}
export interface IProfile {
    action: ProfileAction;
    id?: string;
}
/**
 * Upload channel payload: without id, every upload of the page answers
 */
export interface IUpload {
    action: UploadAction;
    id?: string;
}
/**
 * Form channel payload: without id, every form of the page answers
 */
export interface IForm {
    action: FormAction;
    id?: string;
}
export interface IPopover {
    action: PopoverAction;
    id?: string;
    rect?: DOMRect;
}
export interface IPopoverStatus {
    status: PopoverStatus;
    id?: string;
}

export interface IAjaxify {
    action: AjaxifyAction;
    id?: string;
    url?: string;
    method?: string;
    /** A form posted as multipart, or an object posted as JSON. */
    body?: FormData | object;
}
export interface IAjaxifyResponse {
    element?: string;
    toast?: IToast;
    ajaxify?: IAjaxify;
}