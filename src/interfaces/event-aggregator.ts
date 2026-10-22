import {
    UiColor,
    ModalAction,
    OverlayAction,
    ToasterAction,
    UiToastIcon,
    MenuAction, OverlayStatus, ToasterStatus, MenuStatus, ModalStatus, BadgeAction, ProfileAction,
    ProfileStatus, AjaxifyAction, PopoverAction, PopoverStatus, UploadAction
} from '../enums/event-aggregator';

export interface IOverlay {
    action: OverlayAction;
}
export interface IOverlayStatus {
    status: OverlayStatus;
}

export interface IModal {
    action: ModalAction;
    id?: string;
    url?: string;
    title?: string;
    color?: string;
    content?: string;
}
export interface IModalStatus {
    status: ModalStatus;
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
    color: UiColor;
    title?: string;
    content: string;
    duration?: number;
}
export interface IMenuStatus {
    status: MenuStatus;
}
export interface IMenu {
    action: MenuAction;
}
export interface IBadge {
    action: BadgeAction;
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
    checked?: boolean;
    toast?: IToast;
    ajaxify?: IAjaxify;
}