import { DialogAction, UiColor } from '../enums/event-aggregator';
import {IAjaxify, IToast} from './event-aggregator';

/**
 * Server response for load URL and submit form of a bleet-dialog: content is the whole HTML of the dialog
 */
export interface IDialogResponse {
    color?: UiColor;
    icon?: string | null;  // UiIcon key or inline SVG

    content?: string;

    action?: DialogAction;

    toast?: IToast;
    ajaxify?: IAjaxify,
    redirect?: string;
    refresh?: boolean;
}
