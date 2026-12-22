import { afterEach, describe, expect, it } from 'vitest';
import {
    AjaxifyAction,
    Channels,
    ToasterAction,
    UiLevel,
    publishToastAndAjaxify,
    type IAjaxify,
    type IToaster,
} from '../src/index';
import { mount, record, type IMounted } from './kit';

/**
 * THE ANSWER OF THE SERVER, IN A BROWSER — publishToastAndAjaxify() publishes the toast of an answer on
 * Channels.Toaster (ToasterAction.Add), then its ajaxify on Channels.Ajaxify; what the answer does not carry, or
 * carries as null, is not published. No mock.
 */

let mounted: IMounted | null = null;

afterEach(() => {
    let stopped: Promise<void> = Promise.resolve();
    if (mounted !== null) {
        stopped = mounted.stop();
        mounted = null;
    }
    return stopped;
});

describe('publishToastAndAjaxify', () => {
    it('publishes the toast, then the ajaxify, of an answer that carries both', async () => {
        mounted = await mount('<div></div>');
        const toasters = record<IToaster>(mounted.ea, Channels.Toaster);
        const ajaxifies = record<IAjaxify>(mounted.ea, Channels.Ajaxify);

        publishToastAndAjaxify(mounted.ea, {
            toast: {
                level: UiLevel.Success,
                title: 'Saved',
                content: 'The element is saved.',
            },
            ajaxify: {
                id: 'list',
                url: '/list',
                action: AjaxifyAction.Refresh,
            },
        });

        expect(toasters).toHaveLength(1);
        expect(toasters[0].action).toBe(ToasterAction.Add);
        expect(toasters[0].toast?.title).toBe('Saved');
        expect(ajaxifies).toHaveLength(1);
        expect(ajaxifies[0].id).toBe('list');
    });

    it('publishes nothing for what the answer does not carry, or carries as null', async () => {
        mounted = await mount('<div></div>');
        const toasters = record<IToaster>(mounted.ea, Channels.Toaster);
        const ajaxifies = record<IAjaxify>(mounted.ea, Channels.Ajaxify);

        publishToastAndAjaxify(mounted.ea, {});
        publishToastAndAjaxify(mounted.ea, {
            toast: null,
            ajaxify: null,
        });
        publishToastAndAjaxify(mounted.ea, {
            ajaxify: {
                id: 'list',
                url: '/list',
                action: AjaxifyAction.Refresh,
            },
        });

        expect(toasters).toHaveLength(0);
        expect(ajaxifies).toHaveLength(1);
    });
});
