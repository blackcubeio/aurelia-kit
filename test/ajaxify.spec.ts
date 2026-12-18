import { afterEach, describe, expect, inject, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import {
    AjaxifyAction,
    Channels,
    ToasterAction,
    UiLevel,
    type IAjaxify,
    type IToaster,
} from '../src/index';
import { mount, record, settle, type IMounted } from './kit';

/**
 * AJAXIFY, IN A BROWSER — `<blak-ajaxify>`, the zone that fetches its content again, and `blak-ajaxify-trigger`, the
 * element that posts what it holds and applies the answer, on the markup of the contract of the kit, against the PHP
 * server of the tests (`test/server-php`). No mock.
 */

const SERVER = inject('server');

/** The page of the test: stopped after it. */
let mounted: IMounted | null = null;

afterEach(() => {
    let stopped = Promise.resolve();
    if (mounted !== null) {
        stopped = mounted.stop();
        mounted = null;
    }
    return stopped;
});

/** What the server received, read in the fragment it sent. */
function echoOf(page: IMounted): Record<string, unknown> {
    return JSON.parse(page.query('[data-test=echo]').textContent ?? '{}') as Record<string, unknown>;
}

/** The requests sent to the server of the tests since the page loaded. */
function requestsToServer(): number {
    return performance.getEntriesByType('resource').filter((entry) => entry.name.startsWith(SERVER)).length;
}

/** Waits for the fragment of the server in the zone. */
function fragmentShown(page: IMounted): Promise<void> {
    return vi.waitFor(() => {
        expect(page.host.querySelector('[data-test=echo]')).not.toBe(null);
    });
}

const ZONE = '<blak-ajaxify id="zone" url="' + SERVER + '/ajaxify/fragments?from=zone"><p data-test="php">Rendered by PHP</p></blak-ajaxify>';

describe('<blak-ajaxify>', () => {
    it('Refresh GETs its own url with X-Requested-For: Ajaxify, and the answer replaces its content', () => {
        return mount(ZONE).then((page) => {
            mounted = page;

            page.ea.publish(Channels.Ajaxify, <IAjaxify>{ action: AjaxifyAction.Refresh, id: 'zone' });

            return fragmentShown(page).then(() => {
                expect(page.host.querySelector('[data-test=php]')).toBe(null);
                expect(echoOf(page)).toMatchObject({
                    method: 'GET',
                    query: { from: 'zone' },
                    requestedWith: 'XMLHttpRequest',
                    requestedFor: 'Ajaxify',
                });
            });
        });
    });

    it('the blak-* attributes of the fragment work: its blak-toaster-trigger publishes its toast', () => {
        return mount(ZONE).then((page) => {
            mounted = page;
            const toasts = record<IToaster>(page.ea, Channels.Toaster);

            page.ea.publish(Channels.Ajaxify, <IAjaxify>{ action: AjaxifyAction.Refresh, id: 'zone' });

            return fragmentShown(page).then(() => {
                return userEvent.click(page.query('[data-test=fragment-toast]'));
            }).then(() => {
                expect(toasts.length).toBe(1);
                expect(toasts[0].action).toBe(ToasterAction.Add);
                expect(toasts[0].toast).toMatchObject({ level: UiLevel.Info, content: 'From the fragment' });
            });
        });
    });

    it('Refresh with a url GETs the url of the event', () => {
        return mount(ZONE).then((page) => {
            mounted = page;

            page.ea.publish(Channels.Ajaxify, <IAjaxify>{ action: AjaxifyAction.Refresh, id: 'zone', url: SERVER + '/ajaxify/fragments?from=event' });

            return fragmentShown(page).then(() => {
                expect(echoOf(page).query).toEqual({ from: 'event' });
            });
        });
    });

    it('a zone ignores the events of another id', () => {
        return mount(ZONE).then((page) => {
            mounted = page;
            const requestsBefore = requestsToServer();

            page.ea.publish(Channels.Ajaxify, <IAjaxify>{ action: AjaxifyAction.Refresh, id: 'other' });

            return settle(300).then(() => {
                expect(page.host.querySelector('[data-test=php]')).not.toBe(null);
                expect(requestsToServer()).toBe(requestsBefore);
            });
        });
    });

    it('an event without id reaches every zone', () => {
        return mount(ZONE).then((page) => {
            mounted = page;

            page.ea.publish(Channels.Ajaxify, <IAjaxify>{ action: AjaxifyAction.Refresh });

            return fragmentShown(page).then(() => {
                expect(page.host.querySelector('[data-test=php]')).toBe(null);
            });
        });
    });

    it('Run sends a FormData body as multipart, POST by default', () => {
        return mount(ZONE).then((page) => {
            mounted = page;
            const body = new FormData();
            body.append('name', 'Ada');

            page.ea.publish(Channels.Ajaxify, <IAjaxify>{ action: AjaxifyAction.Run, id: 'zone', body });

            return fragmentShown(page).then(() => {
                expect(echoOf(page)).toMatchObject({
                    method: 'POST',
                    query: { from: 'zone' },
                    fields: { name: 'Ada' },
                    contentType: 'multipart/form-data',
                    requestedFor: 'Ajaxify',
                });
            });
        });
    });

    it('Run sends any other body as JSON, with the method of the event', () => {
        return mount(ZONE).then((page) => {
            mounted = page;

            page.ea.publish(Channels.Ajaxify, <IAjaxify>{ action: AjaxifyAction.Run, id: 'zone', method: 'put', body: { name: 'Ada' } });

            return fragmentShown(page).then(() => {
                expect(echoOf(page)).toMatchObject({
                    method: 'PUT',
                    json: { name: 'Ada' },
                    contentType: 'application/json',
                    requestedFor: 'Ajaxify',
                });
            });
        });
    });

    it('Run without body sends the form the zone holds, to the form action when neither the event nor the zone has a url', () => {
        const markup = '<blak-ajaxify id="zone"><form action="' + SERVER + '/ajaxify/fragments?from=form" method="post">'
            + '<input type="text" name="title" value="Hello"></form></blak-ajaxify>';

        return mount(markup).then((page) => {
            mounted = page;

            page.ea.publish(Channels.Ajaxify, <IAjaxify>{ action: AjaxifyAction.Run, id: 'zone' });

            return fragmentShown(page).then(() => {
                expect(echoOf(page)).toMatchObject({
                    method: 'POST',
                    query: { from: 'form' },
                    fields: { title: 'Hello' },
                    contentType: 'multipart/form-data',
                });
            });
        });
    });

    it('Run without body sends the form the zone is inside', () => {
        const markup = '<form action="' + SERVER + '/ajaxify/fragments?from=around" method="post">'
            + '<input type="text" name="title" value="Around">'
            + '<blak-ajaxify id="zone"><p data-test="php">Rendered by PHP</p></blak-ajaxify></form>';

        return mount(markup).then((page) => {
            mounted = page;

            page.ea.publish(Channels.Ajaxify, <IAjaxify>{ action: AjaxifyAction.Run, id: 'zone' });

            return fragmentShown(page).then(() => {
                expect(echoOf(page)).toMatchObject({
                    query: { from: 'around' },
                    fields: { title: 'Around' },
                });
            });
        });
    });

    it('a request that fails keeps the content', () => {
        return mount(ZONE).then((page) => {
            mounted = page;
            const requestsBefore = requestsToServer();

            page.ea.publish(Channels.Ajaxify, <IAjaxify>{ action: AjaxifyAction.Refresh, id: 'zone', url: SERVER + '/ajaxify/failures' });

            return vi.waitFor(() => {
                expect(requestsToServer()).toBe(requestsBefore + 1);
            }).then(() => {
                return settle();
            }).then(() => {
                expect(page.host.querySelector('[data-test=php]')).not.toBe(null);
            });
        });
    });
});

describe('blak-ajaxify-trigger', () => {
    const TRIGGER_FORM = '<form action="' + SERVER + '/ajaxify/fragments?from=form" method="post">'
        + '<input type="hidden" name="_csrf" value="token-1">'
        + '<input type="text" name="extra" value="linked" data-ajaxify="row">'
        + '<input type="text" name="outside" value="not sent">'
        + '<div blak-ajaxify-trigger="url: ' + SERVER + '/ajaxify/triggers; id: row" data-state="off" data-test="trigger">'
        + '<input type="checkbox" name="active" value="yes" checked>'
        + '<input type="checkbox" name="unchecked" value="no">'
        + '<input type="text" name="label" value="Row 1">'
        + '<select name="role"><option value="admin" selected>Admin</option></select>'
        + '<textarea name="note">Hi</textarea>'
        + '</div></form>';

    it('a click posts the inputs it holds, the _csrf of its form and the data-ajaxify inputs of its id', () => {
        return mount(TRIGGER_FORM).then((page) => {
            mounted = page;
            const trigger = page.query('[data-test=trigger]');

            trigger.click();

            return vi.waitFor(() => {
                expect(trigger.getAttribute('data-state')).toBe('on');
            }).then(() => {
                const received = JSON.parse(trigger.getAttribute('data-received') ?? '{}') as Record<string, unknown>;
                expect(received).toMatchObject({
                    method: 'POST',
                    fields: { active: 'yes', label: 'Row 1', role: 'admin', note: 'Hi', _csrf: 'token-1', extra: 'linked' },
                    contentType: 'multipart/form-data',
                    requestedWith: 'XMLHttpRequest',
                    requestedFor: null,
                });
            });
        });
    });

    it('the answer is applied: the element takes the attributes and the states of the one of the server, its toast and its ajaxify are published', () => {
        return mount(TRIGGER_FORM).then((page) => {
            mounted = page;
            const trigger = page.query('[data-test=trigger]');
            const checkbox = trigger.querySelector<HTMLInputElement>('input[name=active]');
            const toasts = record<IToaster>(page.ea, Channels.Toaster);
            const ajaxifies = record<IAjaxify>(page.ea, Channels.Ajaxify);

            trigger.click();

            return vi.waitFor(() => {
                expect(trigger.getAttribute('data-state')).toBe('on');
            }).then(() => {
                expect(checkbox?.checked).toBe(false);
                expect(trigger.hasAttribute('data-test')).toBe(false);
                expect(toasts).toEqual([{ action: ToasterAction.Add, toast: { level: 'success', content: 'Updated.' } }]);
                expect(ajaxifies).toEqual([{ id: 'zone', url: null, action: AjaxifyAction.Refresh }]);
            });
        });
    });

    it('its ajaxify refreshes the zone it names', () => {
        const markup = ZONE + '<div blak-ajaxify-trigger="url: ' + SERVER + '/ajaxify/triggers" data-test="trigger"><input type="checkbox" name="active" value="yes"></div>';

        return mount(markup).then((page) => {
            mounted = page;

            page.query('[data-test=trigger]').click();

            return fragmentShown(page).then(() => {
                expect(echoOf(page)).toMatchObject({ method: 'GET', query: { from: 'zone' } });
            });
        });
    });

    it('without url, it posts to the action of its form, with the method of the form', () => {
        const markup = '<form action="' + SERVER + '/ajaxify/triggers?from=form" method="post">'
            + '<div blak-ajaxify-trigger data-test="trigger"><input type="text" name="label" value="Row 2"></div></form>';

        return mount(markup).then((page) => {
            mounted = page;
            const trigger = page.query('[data-test=trigger]');

            trigger.click();

            return vi.waitFor(() => {
                expect(trigger.getAttribute('data-state')).toBe('on');
            }).then(() => {
                const received = JSON.parse(trigger.getAttribute('data-received') ?? '{}') as Record<string, unknown>;
                expect(received).toMatchObject({ method: 'POST', query: { from: 'form' }, fields: { label: 'Row 2' } });
            });
        });
    });

    it('event: change — the request leaves when what it holds changes', () => {
        const markup = '<div blak-ajaxify-trigger="url: ' + SERVER + '/ajaxify/triggers; event: change" data-test="trigger">'
            + '<select name="role" data-test="role"><option value="reader" selected>Reader</option><option value="admin">Admin</option></select></div>';

        return mount(markup).then((page) => {
            mounted = page;
            const trigger = page.query('[data-test=trigger]');

            return userEvent.selectOptions(page.query('[data-test=role]'), 'admin').then(() => {
                return vi.waitFor(() => {
                    expect(trigger.getAttribute('data-state')).toBe('on');
                });
            }).then(() => {
                const received = JSON.parse(trigger.getAttribute('data-received') ?? '{}') as Record<string, unknown>;
                expect(received).toMatchObject({ fields: { role: 'admin' } });
            });
        });
    });

    it('a request that fails publishes a danger toast with error-title and error-content', () => {
        const markup = '<div blak-ajaxify-trigger="url: ' + SERVER + '/ajaxify/failures; error-title: Oops; error-content: Not saved" data-test="trigger"></div>';

        return mount(markup).then((page) => {
            mounted = page;
            const toasts = record<IToaster>(page.ea, Channels.Toaster);

            page.query('[data-test=trigger]').click();

            return vi.waitFor(() => {
                expect(toasts).toEqual([
                    { action: ToasterAction.Add, toast: { level: UiLevel.Danger, title: 'Oops', content: 'Not saved', duration: 5000 } },
                ]);
            });
        });
    });

    it('without error-content, a request that fails publishes no toast', () => {
        const markup = '<div blak-ajaxify-trigger="url: ' + SERVER + '/ajaxify/failures" data-test="trigger"></div>';

        return mount(markup).then((page) => {
            mounted = page;
            const toasts = record<IToaster>(page.ea, Channels.Toaster);
            const requestsBefore = requestsToServer();

            page.query('[data-test=trigger]').click();

            return vi.waitFor(() => {
                expect(requestsToServer()).toBe(requestsBefore + 1);
            }).then(() => {
                return settle();
            }).then(() => {
                expect(toasts).toEqual([]);
            });
        });
    });

    it('mode publishOnly: no request; its disabled inputs enabled, the linked values copied, a Run published for its target', () => {
        const markup = '<form action="' + SERVER + '/ajaxify/fragments" method="post">'
            + '<select name="source" data-ajaxify="row" data-ajaxify-target="copy"><option value="b" selected>B</option></select>'
            + '<div blak-ajaxify-trigger="mode: publishOnly; id: row; target: zone; url: ' + SERVER + '/ajaxify/fragments?from=publish; method: PATCH" data-test="trigger">'
            + '<input type="hidden" name="copy" value="" data-test="copy">'
            + '<input type="text" name="locked" value="v" disabled data-test="locked">'
            + '</div></form>';

        return mount(markup).then((page) => {
            mounted = page;
            const ajaxifies = record<IAjaxify>(page.ea, Channels.Ajaxify);
            const requestsBefore = requestsToServer();

            page.query('[data-test=trigger]').click();

            return settle().then(() => {
                expect(page.query<HTMLInputElement>('[data-test=copy]').value).toBe('b');
                expect(page.query<HTMLInputElement>('[data-test=locked]').disabled).toBe(false);
                expect(ajaxifies).toEqual([
                    { action: AjaxifyAction.Run, id: 'zone', url: SERVER + '/ajaxify/fragments?from=publish', method: 'PATCH' },
                ]);
                expect(requestsToServer()).toBe(requestsBefore);
            });
        });
    });

    it('mode publishOnly: the zone it targets posts its form', () => {
        const markup = '<form action="' + SERVER + '/ajaxify/fragments?from=form" method="post">'
            + '<blak-ajaxify id="zone"><p data-test="php">Rendered by PHP</p></blak-ajaxify>'
            + '<div blak-ajaxify-trigger="mode: publishOnly; target: zone" data-test="trigger">'
            + '<input type="text" name="locked" value="v" disabled>'
            + '</div></form>';

        return mount(markup).then((page) => {
            mounted = page;

            page.query('[data-test=trigger]').click();

            return fragmentShown(page).then(() => {
                expect(echoOf(page)).toMatchObject({
                    method: 'POST',
                    query: { from: 'form' },
                    fields: { locked: 'v' },
                    requestedFor: 'Ajaxify',
                });
            });
        });
    });
});
