import {UiLevel, UiToastIcon} from '../enums/event-aggregator';
import {IToast} from '../interfaces/event-aggregator';

/**
 * A toast with its defaults filled, the same for the bleet-toaster attribute and AbstractToaster.
 */
export interface IToastWithDefaults extends IToast {
    id: string;
    icon: UiToastIcon;
    duration: number;
    reload: boolean | number;
}

/**
 * The defaults of a published toast: an id when none is given, the Info level and icon, no duration (it stays until
 * closed), no reload of the page. A value missing, null or empty (0 for the reload) takes its default.
 */
export function buildToast(toast: IToast): IToastWithDefaults
{
    const level = toast.level as string | undefined | null;
    const icon = toast.icon as string | undefined | null;
    return {
        ...toast,
        id: toast.id !== undefined && toast.id !== null && toast.id !== '' ? toast.id : `toast-${Math.random().toString(36).substring(2, 15)}`,
        level: level !== undefined && level !== null && level !== '' ? toast.level : UiLevel.Info,
        icon: icon !== undefined && icon !== null && icon !== '' ? toast.icon as UiToastIcon : UiToastIcon.Info,
        duration: toast.duration !== undefined && toast.duration !== null ? toast.duration : 0,
        reload: toast.reload !== undefined && toast.reload !== null && toast.reload !== 0 ? toast.reload : false,
    };
}

/**
 * A manual popover container (popover="manual") shown again when it already was, so that it passes over what opened
 * since (a dialog opened by showModal(), top layer).
 */
export function raisePopover(element: HTMLElement): void
{
    if (element.hasAttribute('popover') === true) {
        if (element.matches(':popover-open') === true) {
            element.hidePopover();
        }
        element.showPopover();
    }
}

/**
 * The popover container hidden, once its last toast is gone.
 */
export function lowerPopover(element: HTMLElement): void
{
    if (element.hasAttribute('popover') === true && element.matches(':popover-open') === true) {
        element.hidePopover();
    }
}
