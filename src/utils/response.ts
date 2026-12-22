import {IEventAggregator} from 'aurelia';
import {Channels, ToasterAction} from '../enums/event-aggregator';
import {IAjaxify, IToast, IToaster} from '../interfaces/event-aggregator';

/**
 * What a server answer carries for the page: a toast to show, a blak-ajaxify zone to refresh.
 */
export interface IToastAjaxify {
    toast?: IToast | null;
    ajaxify?: IAjaxify | null;
}

/**
 * Publishes the toast of a server answer to the blak-toaster, then its ajaxify to the blak-ajaxify zones; what the
 * answer does not carry is not published. The answer of a blak-dialog, of a blak-ajaxify-trigger and of an
 * application attribute that calls the server go through it alike.
 */
export function publishToastAndAjaxify(ea: IEventAggregator, response: IToastAjaxify): void
{
    if (response.toast !== undefined && response.toast !== null) {
        ea.publish(Channels.Toaster, <IToaster>{
            action: ToasterAction.Add,
            toast: response.toast,
        });
    }
    if (response.ajaxify !== undefined && response.ajaxify !== null) {
        ea.publish(Channels.Ajaxify, response.ajaxify);
    }
}
