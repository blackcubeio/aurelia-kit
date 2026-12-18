import { DialogResponseAction } from '../enums/event-aggregator';
import {IAjaxify, IToast} from './event-aggregator';

/**
 * Server response for load URL and submit form of a blak-dialog: content is the whole HTML of the dialog
 */
export interface IDialogResponse {
    icon?: string | null;  // UiIcon key or inline SVG

    content?: string;

    action?: DialogResponseAction;

    toast?: IToast;
    ajaxify?: IAjaxify,
    redirect?: string;
    refresh?: boolean;
}
