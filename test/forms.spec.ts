import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { CustomElement } from 'aurelia';
import {
    AbstractDropdown,
    Channels,
    FormAction,
    type IDropdownOption,
    type IForm,
} from '../src/index';
import { mount, settle, type IMounted } from './kit';

/**
 * THE FORMS, IN A BROWSER — `blak-password`, `blak-focus`, `blak-first-error`, `blak-dropdown` and an element of a
 * SPA extending `AbstractDropdown`, on the markup of the contract of the kit: the real focus, the real keyboard, the
 * real native select. No mock.
 */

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

/** The element that has the focus. */
function focusedOf(page: IMounted): Element | null {
    return page.platform.document.activeElement;
}

/** The trimmed texts of the elements matching a selector. */
function textsOf(page: IMounted, selector: string): string[] {
    return Array.from(page.host.querySelectorAll<HTMLElement>(selector)).map((element) => (element.textContent ?? '').trim());
}

describe('blak-password', () => {
    const PASSWORD = '<div blak-password>'
        + '<input type="password" name="secret" value="s3cret" data-test="input">'
        + '<button type="button" data-password="toggle" data-test="toggle">'
        + '<span data-password="icon-hidden" data-password-show="" data-password-hide="hidden" data-test="icon-hidden">h</span>'
        + '<span data-password="icon-visible" data-password-show="" data-password-hide="hidden" class="hidden" data-test="icon-visible">v</span>'
        + '</button></div>';

    it('its toggle switches the input between password and text, and the classes of the two icons', () => {
        return mount(PASSWORD).then((page) => {
            mounted = page;
            const input = page.query<HTMLInputElement>('[data-test=input]');
            const iconHidden = page.query('[data-test=icon-hidden]');
            const iconVisible = page.query('[data-test=icon-visible]');

            return userEvent.click(page.query('[data-test=toggle]')).then(() => {
                expect(input.type).toBe('text');
                expect(iconHidden.classList.contains('hidden')).toBe(true);
                expect(iconVisible.classList.contains('hidden')).toBe(false);
                return userEvent.click(page.query('[data-test=toggle]'));
            }).then(() => {
                expect(input.type).toBe('password');
                expect(iconHidden.classList.contains('hidden')).toBe(false);
                expect(iconVisible.classList.contains('hidden')).toBe(true);
                expect(input.value).toBe('s3cret');
            });
        });
    });
});

describe('blak-focus', () => {
    it('an element of the page takes the focus once attached', () => {
        return mount('<input name="first" data-test="first"><input blak-focus name="second" data-test="field">').then((page) => {
            mounted = page;

            return vi.waitFor(() => {
                expect(focusedOf(page)).toBe(page.query('[data-test=field]'));
            });
        });
    });

    it('an element shown later by a condition of the page takes the focus as it appears', () => {
        const component = { shown: false };

        return mount('<input data-test="first"><div if.bind="shown"><input blak-focus data-test="late"></div>', [], component).then((page) => {
            mounted = page;

            return settle(100).then(() => {
                expect(page.host.querySelector('[data-test=late]')).toBe(null);
                component.shown = true;
                return vi.waitFor(() => {
                    expect(focusedOf(page)).toBe(page.query('[data-test=late]'));
                });
            });
        });
    });
});

describe('blak-first-error', () => {
    const FORMS = '<form blak-first-error="account" novalidate>'
        + '<input name="email" data-test="email">'
        + '<input name="name" aria-invalid="true" data-test="name">'
        + '<input name="city" aria-invalid="true" data-test="city">'
        + '</form>'
        + '<form blak-first-error="other" novalidate><input name="code" aria-invalid="true" data-test="code"></form>';

    it('FormAction.FirstError with its id focuses its first [aria-invalid=true]; another id does nothing', () => {
        return mount(FORMS).then((page) => {
            mounted = page;

            page.ea.publish(Channels.Form, <IForm>{ action: FormAction.FirstError, id: 'nobody' });

            return settle(100).then(() => {
                expect(focusedOf(page)).toBe(page.platform.document.body);
                page.ea.publish(Channels.Form, <IForm>{ action: FormAction.FirstError, id: 'account' });
                return vi.waitFor(() => {
                    expect(focusedOf(page)).toBe(page.query('[data-test=name]'));
                });
            });
        });
    });

    it('FormAction.FirstError without id reaches a form that has an id', () => {
        return mount('<form blak-first-error="account" novalidate><input aria-invalid="false"><input aria-invalid="true" data-test="name"></form>').then((page) => {
            mounted = page;

            page.ea.publish(Channels.Form, <IForm>{ action: FormAction.FirstError });

            return vi.waitFor(() => {
                expect(focusedOf(page)).toBe(page.query('[data-test=name]'));
            });
        });
    });

    it('FormAction.FirstError with a null or an empty id reaches a form that has an id', () => {
        return mount('<form blak-first-error="account" novalidate><input aria-invalid="true" data-test="first"><input aria-invalid="true" data-test="second"></form>').then((page) => {
            mounted = page;

            page.ea.publish(Channels.Form, { action: FormAction.FirstError, id: null });

            return vi.waitFor(() => {
                expect(focusedOf(page)).toBe(page.query('[data-test=first]'));
            }).then(() => {
                page.query('[data-test=second]').focus();
                page.ea.publish(Channels.Form, <IForm>{ action: FormAction.FirstError, id: '' });
                return vi.waitFor(() => {
                    expect(focusedOf(page)).toBe(page.query('[data-test=first]'));
                });
            });
        });
    });

    it('the field is read on the next frame: an invalid mark rendered after the event is taken', () => {
        return mount(FORMS).then((page) => {
            mounted = page;

            page.ea.publish(Channels.Form, <IForm>{ action: FormAction.FirstError, id: 'account' });
            page.query('[data-test=email]').setAttribute('aria-invalid', 'true');

            return vi.waitFor(() => {
                expect(focusedOf(page)).toBe(page.query('[data-test=email]'));
            });
        });
    });

    it('a form without a field in error keeps the focus where it is', () => {
        return mount('<input data-test="outside"><form blak-first-error="clean" novalidate><input aria-invalid="false"></form>').then((page) => {
            mounted = page;
            page.query('[data-test=outside]').focus();

            page.ea.publish(Channels.Form, <IForm>{ action: FormAction.FirstError, id: 'clean' });

            return settle(100).then(() => {
                expect(focusedOf(page)).toBe(page.query('[data-test=outside]'));
            });
        });
    });
});

describe('blak-dropdown', () => {
    /** The options of the native select: a placeholder, two groups, a disabled one. */
    const OPTIONS = '<option value="">Choose</option>'
        + '<optgroup label="Europe"><option value="fr">France</option><option value="de">Germany</option></optgroup>'
        + '<optgroup label="Asia"><option value="jp">Japan</option><option value="cn" disabled>China</option></optgroup>';

    const ITEM_TEMPLATE = '<template data-dropdown="item-template">'
        + '<button type="button" data-value data-dropdown-show="is-selected" data-dropdown-hide="is-unselected" data-dropdown-disabled="is-disabled">'
        + '<span data-dropdown="item-text"></span>'
        + '<span data-dropdown="item-check" data-dropdown-show="check-on" data-dropdown-hide="hidden"></span>'
        + '</button></template>'
        + '<template data-dropdown="group-template"><div data-dropdown="group" role="presentation"><span data-dropdown="group-label"></span></div></template>';

    /** The markup of the select widget: its options, the search, the multiple choice, the tags, the count text. */
    interface IDropdownMarkup {
        multiple?: boolean;
        searchable?: boolean;
        tags?: boolean;
        count?: boolean;
        disabled?: boolean;
    }

    function dropdownMarkup(markup: IDropdownMarkup): string {
        const select = '<select name="country"' + (markup.multiple === true ? ' multiple' : '') + (markup.disabled === true ? ' disabled' : '')
            + ' aria-hidden="true" tabindex="-1" data-test="select">'
            + (markup.multiple === true ? OPTIONS.replace('<option value="">Choose</option>', '') : OPTIONS)
            + '</select>';
        const content = markup.tags === true
            ? '<span data-dropdown="tags" data-test="tags"><span data-dropdown="placeholder" data-test="placeholder">Choose</span></span>'
            : '<span data-dropdown="value" data-test="value"></span>';
        const tagTemplate = markup.tags === true
            ? '<template data-dropdown="tag-template"><span data-tag-value data-test="tag"><span data-dropdown="tag-text"></span>'
                + '<span data-dropdown="tag-remove" role="button" data-test="tag-remove">x</span></span></template>'
            : '';
        const countTemplate = markup.count === true ? '<template data-dropdown="count">{count} selected</template>' : '';
        const search = markup.searchable === true ? '<input type="text" data-dropdown="search" data-test="search">' : '';

        return '<div blak-dropdown data-test="dropdown">' + select
            + '<button type="button" aria-expanded="false" data-test="button">' + content + '</button>'
            + tagTemplate + countTemplate
            + '<div data-dropdown="items" role="listbox" tabindex="-1" hidden data-test="items">' + search
            + '<div data-dropdown="items-container"></div>'
            + '<div data-dropdown="empty" hidden data-test="empty">No result</div>'
            + ITEM_TEMPLATE
            + '</div></div>'
            + '<button type="button" data-test="outside">Outside</button>';
    }

    /** The item of a value. */
    function itemOf(page: IMounted, value: string): HTMLElement {
        return page.query('[data-dropdown=items-container] [data-value="' + value + '"]');
    }

    /** The texts of the items not hidden. */
    function visibleItemsOf(page: IMounted): string[] {
        return Array.from(page.host.querySelectorAll<HTMLElement>('[data-dropdown=items-container] [data-value]')).filter((item) => item.hidden === false)
            .map((item) => (item.textContent ?? '').trim());
    }

    /** The values the native select dispatched a change with. */
    function changesOf(page: IMounted): string[][] {
        const changes: string[][] = [];
        const select = page.query<HTMLSelectElement>('[data-test=select]');
        select.addEventListener('change', () => {
            changes.push(Array.from(select.selectedOptions).map((option) => option.value));
        });
        return changes;
    }

    /** Opens the panel by its button. */
    function openPanel(page: IMounted): Promise<void> {
        return userEvent.click(page.query('[data-test=button]')).then(() => {
            expect(page.query('[data-test=items]').hidden).toBe(false);
        });
    }

    it('its items are built from the options and the groups; the selected one, the disabled one and the button follow', () => {
        return mount(dropdownMarkup({})).then((page) => {
            mounted = page;
            const button = page.query('[data-test=button]');
            const items = page.query('[data-test=items]');

            expect(textsOf(page, '[data-dropdown=items-container] [data-value]')).toEqual(['Choose', 'France', 'Germany', 'Japan', 'China']);
            expect(textsOf(page, '[data-dropdown=group-label]')).toEqual(['Europe', 'Asia']);
            expect(itemOf(page, '').getAttribute('aria-selected')).toBe('true');
            expect(itemOf(page, '').classList.contains('is-selected')).toBe(true);
            expect(itemOf(page, 'fr').classList.contains('is-unselected')).toBe(true);
            expect(itemOf(page, 'fr').getAttribute('role')).toBe('option');
            expect(itemOf(page, 'cn').getAttribute('aria-disabled')).toBe('true');
            expect(itemOf(page, 'cn').classList.contains('is-disabled')).toBe(true);
            expect(page.query('[data-test=value]').textContent).toBe('Choose');
            expect(button.getAttribute('aria-haspopup')).toBe('listbox');
            expect(button.getAttribute('aria-controls')).toBe(items.id);
            expect(items.id).not.toBe('');
        });
    });

    it('its button opens the panel on its selection; a single choice dispatches change, shows it and closes the panel', () => {
        return mount(dropdownMarkup({})).then((page) => {
            mounted = page;
            const changes = changesOf(page);
            const button = page.query('[data-test=button]');

            return openPanel(page).then(() => {
                expect(button.getAttribute('aria-expanded')).toBe('true');
                return vi.waitFor(() => {
                    expect(focusedOf(page)).toBe(itemOf(page, ''));
                });
            }).then(() => {
                return userEvent.click(itemOf(page, 'fr'));
            }).then(() => {
                expect(changes).toEqual([['fr']]);
                expect(page.query<HTMLSelectElement>('[data-test=select]').value).toBe('fr');
                expect(page.query('[data-test=value]').textContent).toBe('France');
                expect(itemOf(page, 'fr').classList.contains('is-selected')).toBe(true);
                expect(itemOf(page, 'fr').querySelector('[data-dropdown=item-check]')?.classList.contains('check-on')).toBe(true);
                expect(itemOf(page, '').classList.contains('is-unselected')).toBe(true);
                expect(page.query('[data-test=items]').hidden).toBe(true);
                expect(button.getAttribute('aria-expanded')).toBe('false');
                return vi.waitFor(() => {
                    expect(focusedOf(page)).toBe(button);
                });
            });
        });
    });

    it('a click reaching a disabled item chooses nothing', () => {
        return mount(dropdownMarkup({})).then((page) => {
            mounted = page;
            const changes = changesOf(page);

            return openPanel(page).then(() => {
                itemOf(page, 'cn').querySelector('[data-dropdown=item-text]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
                expect(changes).toEqual([]);
                expect(page.query<HTMLSelectElement>('[data-test=select]').value).toBe('');
                expect(page.query('[data-test=items]').hidden).toBe(false);
            });
        });
    });

    it('Escape and a click outside close the panel', () => {
        return mount(dropdownMarkup({})).then((page) => {
            mounted = page;

            return openPanel(page).then(() => {
                return vi.waitFor(() => {
                    expect(focusedOf(page)).toBe(itemOf(page, ''));
                });
            }).then(() => {
                return userEvent.keyboard('{Escape}');
            }).then(() => {
                return vi.waitFor(() => {
                    expect(page.query('[data-test=items]').hidden).toBe(true);
                });
            }).then(() => {
                return openPanel(page);
            }).then(() => {
                return userEvent.click(page.query('[data-test=outside]'));
            }).then(() => {
                return vi.waitFor(() => {
                    expect(page.query('[data-test=items]').hidden).toBe(true);
                });
            });
        });
    });

    it('Escape and a click outside set aria-expanded back to false: a dialog that holds it reads it', () => {
        return mount(dropdownMarkup({})).then((page) => {
            mounted = page;
            const button = page.query('[data-test=button]');

            return openPanel(page).then(() => {
                expect(button.getAttribute('aria-expanded')).toBe('true');
                return userEvent.keyboard('{Escape}');
            }).then(() => {
                return vi.waitFor(() => {
                    expect(page.query('[data-test=items]').hidden).toBe(true);
                });
            }).then(() => {
                expect(button.getAttribute('aria-expanded')).toBe('false');
                return openPanel(page);
            }).then(() => {
                expect(button.getAttribute('aria-expanded')).toBe('true');
                return userEvent.click(page.query('[data-test=outside]'));
            }).then(() => {
                return vi.waitFor(() => {
                    expect(page.query('[data-test=items]').hidden).toBe(true);
                });
            }).then(() => {
                expect(button.getAttribute('aria-expanded')).toBe('false');
            });
        });
    });

    it('the search takes the focus, filters the items and their groups, shows the empty text; closing clears it', () => {
        return mount(dropdownMarkup({ searchable: true })).then((page) => {
            mounted = page;
            const search = page.query<HTMLInputElement>('[data-test=search]');

            return openPanel(page).then(() => {
                return vi.waitFor(() => {
                    expect(focusedOf(page)).toBe(search);
                });
            }).then(() => {
                return userEvent.fill(search, 'ger');
            }).then(() => {
                expect(visibleItemsOf(page)).toEqual(['Germany']);
                expect(Array.from(page.host.querySelectorAll<HTMLElement>('[data-dropdown=group]')).map((group) => group.hidden)).toEqual([false, true]);
                expect(page.query('[data-test=empty]').hidden).toBe(true);
                return userEvent.fill(search, 'zzz');
            }).then(() => {
                expect(visibleItemsOf(page)).toEqual([]);
                expect(page.query('[data-test=empty]').hidden).toBe(false);
                return userEvent.keyboard('{Escape}');
            }).then(() => {
                return vi.waitFor(() => {
                    expect(page.query('[data-test=items]').hidden).toBe(true);
                });
            }).then(() => {
                expect(search.value).toBe('');
                expect(visibleItemsOf(page)).toEqual(['Choose', 'France', 'Germany', 'Japan', 'China']);
                expect(page.query('[data-test=empty]').hidden).toBe(true);
            });
        });
    });

    it('multiple: a click toggles the option, the panel stays open, the button shows the option then the count text', () => {
        return mount(dropdownMarkup({ multiple: true, count: true })).then((page) => {
            mounted = page;
            const changes = changesOf(page);

            return openPanel(page).then(() => {
                return userEvent.click(itemOf(page, 'fr'));
            }).then(() => {
                expect(page.query('[data-test=value]').textContent).toBe('France');
                return userEvent.click(itemOf(page, 'jp'));
            }).then(() => {
                expect(page.query('[data-test=value]').textContent).toBe('2 selected');
                expect(page.query('[data-test=items]').hidden).toBe(false);
                return userEvent.click(itemOf(page, 'fr'));
            }).then(() => {
                expect(changes).toEqual([['fr'], ['fr', 'jp'], ['jp']]);
                expect(page.query('[data-test=value]').textContent).toBe('Japan');
                expect(itemOf(page, 'fr').classList.contains('is-unselected')).toBe(true);
                expect(itemOf(page, 'jp').classList.contains('is-selected')).toBe(true);
            });
        });
    });

    it('multiple without count template: the number alone', () => {
        return mount(dropdownMarkup({ multiple: true })).then((page) => {
            mounted = page;

            return openPanel(page).then(() => {
                return userEvent.click(itemOf(page, 'fr'));
            }).then(() => {
                return userEvent.click(itemOf(page, 'de'));
            }).then(() => {
                expect(page.query('[data-test=value]').textContent).toBe('2');
            });
        });
    });

    it('tags: one tag per option chosen, the placeholder hidden; removing a tag unselects its option without opening the panel', () => {
        return mount(dropdownMarkup({ multiple: true, tags: true })).then((page) => {
            mounted = page;
            const changes = changesOf(page);

            expect(page.query('[data-test=placeholder]').hidden).toBe(false);

            return openPanel(page).then(() => {
                return userEvent.click(itemOf(page, 'fr'));
            }).then(() => {
                return userEvent.click(itemOf(page, 'jp'));
            }).then(() => {
                expect(textsOf(page, '[data-test=tag] [data-dropdown=tag-text]')).toEqual(['France', 'Japan']);
                expect(page.query('[data-test=placeholder]').hidden).toBe(true);
                return userEvent.keyboard('{Escape}');
            }).then(() => {
                return vi.waitFor(() => {
                    expect(page.query('[data-test=items]').hidden).toBe(true);
                });
            }).then(() => {
                return userEvent.click(page.query('[data-tag-value="fr"] [data-test=tag-remove]'));
            }).then(() => {
                expect(textsOf(page, '[data-test=tag] [data-dropdown=tag-text]')).toEqual(['Japan']);
                expect(changes[changes.length - 1]).toEqual(['jp']);
                expect(itemOf(page, 'fr').classList.contains('is-unselected')).toBe(true);
                expect(page.query('[data-test=items]').hidden).toBe(true);
            });
        });
    });

    it('a value set on the native select by the page is shown on its change event', () => {
        return mount(dropdownMarkup({})).then((page) => {
            mounted = page;
            const select = page.query<HTMLSelectElement>('[data-test=select]');

            select.value = 'de';
            select.dispatchEvent(new Event('change', { bubbles: true }));

            expect(page.query('[data-test=value]').textContent).toBe('Germany');
            expect(itemOf(page, 'de').getAttribute('aria-selected')).toBe('true');
        });
    });

    it('an option added to the native select, inside an optgroup, rebuilds the items', () => {
        return mount(dropdownMarkup({})).then((page) => {
            mounted = page;
            const option = page.platform.document.createElement('option');
            option.value = 'it';
            option.textContent = 'Italy';

            page.query('[data-test=select] optgroup').append(option);

            return vi.waitFor(() => {
                expect(textsOf(page, '[data-dropdown=items-container] [data-value]')).toEqual(['Choose', 'France', 'Germany', 'Italy', 'Japan', 'China']);
            });
        });
    });

    it('the panel does not open while the native select is disabled', () => {
        return mount(dropdownMarkup({ disabled: true })).then((page) => {
            mounted = page;

            return userEvent.click(page.query('[data-test=button]')).then(() => {
                expect(page.query('[data-test=items]').hidden).toBe(true);
                expect(page.query('[data-test=button]').getAttribute('aria-expanded')).toBe('false');
            });
        });
    });
});

describe('AbstractDropdown (SPA)', () => {
    /** The template of the contract; its search field only when asked. */
    function selectTemplate(withSearch: boolean): string {
        return '<template>'
            + '<button ref="button" type="button" aria-expanded.bind="open ? \'true\' : \'false\'" click.trigger="onClickToggle($event)" data-test="button">'
            + '<span data-test="label">${selection.length > 0 ? selection[0].label : placeholder}</span>'
            + '<span repeat.for="row of multiple ? selection : []" data-test="tag">${row.label}'
            + '<span role="button" click.trigger="onClickRemove($event, row)" data-test="tag-remove">x</span></span>'
            + '</button>'
            + '<div ref="panel" hidden.bind="open === false" role="listbox" data-test="panel">'
            + (withSearch === true ? '<input ref="search" value.bind="query" data-test="search">' : '')
            + '<template repeat.for="group of groups">'
            + '<div if.bind="group.label" data-test="group">${group.label}</div>'
            + '<button repeat.for="row of group.rows" type="button" role="option" aria-selected.bind="row.selected ? \'true\' : \'false\'"'
            + ' disabled.bind="row.disabled" click.trigger="onClickItem($event, row)" data-test="row">${row.label}</button>'
            + '</template>'
            + '<div if.bind="empty" data-test="empty">No result</div>'
            + '</div></template>';
    }

    const AppSelect = CustomElement.define({ name: 'app-select', template: selectTemplate(true) }, class AppSelect extends AbstractDropdown<string> {});
    const AppPlainSelect = CustomElement.define({ name: 'app-plain-select', template: selectTemplate(false) }, class AppPlainSelect extends AbstractDropdown<string> {});

    const COUNTRIES: IDropdownOption[] = [
        { value: 'fr', label: 'France', group: 'Europe' },
        { value: 'de', label: 'Germany', group: 'Europe' },
        { value: 'jp', label: 'Japan', group: 'Asia' },
        { value: 'cn', label: 'China', group: 'Asia', disabled: true },
    ];

    /** The page of a SPA: its options and its model. */
    interface ISelectPage {
        options: IDropdownOption[];
        value: string | null;
        values: string[];
        disabled: boolean;
    }

    function selectPage(value: string | null = null): ISelectPage {
        return { options: COUNTRIES, value, values: [], disabled: false };
    }

    const SINGLE = '<app-select options.bind="options" value.two-way="value" disabled.bind="disabled" placeholder="Choose"></app-select>'
        + '<button type="button" data-test="outside">Outside</button>';
    const MULTIPLE = '<app-select multiple.bind="true" options.bind="options" values.two-way="values"></app-select>';

    /** The row of a label. */
    function rowOf(page: IMounted, label: string): HTMLButtonElement {
        const row = Array.from(page.host.querySelectorAll<HTMLButtonElement>('[data-test=row]')).find((button) => (button.textContent ?? '').trim() === label);
        if (row === undefined) {
            throw new Error('no row ' + label);
        }
        return row;
    }

    /** Opens the panel by its button. */
    function openPanel(page: IMounted): Promise<void> {
        return userEvent.click(page.query('[data-test=button]')).then(() => {
            expect(page.query('[data-test=panel]').hidden).toBe(false);
        });
    }

    it('renders the rows by group, the placeholder row first and selected, the disabled row disabled', () => {
        return mount(SINGLE, [AppSelect], selectPage()).then((page) => {
            mounted = page;

            expect(textsOf(page, '[data-test=group]')).toEqual(['Europe', 'Asia']);
            expect(textsOf(page, '[data-test=row]')).toEqual(['Choose', 'France', 'Germany', 'Japan', 'China']);
            expect(rowOf(page, 'Choose').getAttribute('aria-selected')).toBe('true');
            expect(rowOf(page, 'China').disabled).toBe(true);
            expect(page.query('[data-test=label]').textContent).toBe('Choose');
            expect(page.query('[data-test=panel]').hidden).toBe(true);
        });
    });

    it('its button opens the panel on the search field; a single choice sets value, closes the panel, gives the focus back', () => {
        const component = selectPage();

        return mount(SINGLE, [AppSelect], component).then((page) => {
            mounted = page;

            return openPanel(page).then(() => {
                expect(page.query('[data-test=button]').getAttribute('aria-expanded')).toBe('true');
                return vi.waitFor(() => {
                    expect(focusedOf(page)).toBe(page.query('[data-test=search]'));
                });
            }).then(() => {
                return userEvent.click(rowOf(page, 'France'));
            }).then(() => {
                expect(component.value).toBe('fr');
                return vi.waitFor(() => {
                    expect(page.query('[data-test=panel]').hidden).toBe(true);
                    expect(focusedOf(page)).toBe(page.query('[data-test=button]'));
                });
            }).then(() => {
                expect(page.query('[data-test=label]').textContent).toBe('France');
                expect(rowOf(page, 'France').getAttribute('aria-selected')).toBe('true');
                expect(rowOf(page, 'Choose').getAttribute('aria-selected')).toBe('false');
            });
        });
    });

    it('the placeholder row sets value back to null', () => {
        const component = selectPage('fr');

        return mount(SINGLE, [AppSelect], component).then((page) => {
            mounted = page;
            expect(page.query('[data-test=label]').textContent).toBe('France');

            return openPanel(page).then(() => {
                return userEvent.click(rowOf(page, 'Choose'));
            }).then(() => {
                expect(component.value).toBe(null);
                expect(page.query('[data-test=label]').textContent).toBe('Choose');
            });
        });
    });

    it('without search field, it opens on its selection', () => {
        return mount('<app-plain-select options.bind="options" value.two-way="value"></app-plain-select>', [AppPlainSelect], selectPage('de')).then((page) => {
            mounted = page;

            return openPanel(page).then(() => {
                return vi.waitFor(() => {
                    expect(focusedOf(page)).toBe(rowOf(page, 'Germany'));
                });
            });
        });
    });

    it('a value set by the page selects its row', () => {
        const component = selectPage();

        return mount(SINGLE, [AppSelect], component).then((page) => {
            mounted = page;

            component.value = 'jp';

            return settle(50).then(() => {
                expect(page.query('[data-test=label]').textContent).toBe('Japan');
                expect(rowOf(page, 'Japan').getAttribute('aria-selected')).toBe('true');
            });
        });
    });

    it('multiple: a row toggles in values, the panel stays open; a tag removed leaves the panel closed', () => {
        const component = selectPage();

        return mount(MULTIPLE, [AppSelect], component).then((page) => {
            mounted = page;
            expect(textsOf(page, '[data-test=row]')).toEqual(['France', 'Germany', 'Japan', 'China']);

            return openPanel(page).then(() => {
                return userEvent.click(rowOf(page, 'France'));
            }).then(() => {
                return userEvent.click(rowOf(page, 'Japan'));
            }).then(() => {
                expect(component.values).toEqual(['fr', 'jp']);
                expect(page.query('[data-test=panel]').hidden).toBe(false);
                return userEvent.click(rowOf(page, 'France'));
            }).then(() => {
                expect(component.values).toEqual(['jp']);
                return userEvent.click(rowOf(page, 'France'));
            }).then(() => {
                return userEvent.keyboard('{Escape}');
            }).then(() => {
                return vi.waitFor(() => {
                    expect(page.query('[data-test=panel]').hidden).toBe(true);
                });
            }).then(() => {
                expect(textsOf(page, '[data-test=tag]')).toEqual(['Francex', 'Japanx']);
                return userEvent.click(page.query('[data-test=tag-remove]'));
            }).then(() => {
                expect(component.values).toEqual(['jp']);
                expect(page.query('[data-test=panel]').hidden).toBe(true);
            });
        });
    });

    it('a disabled dropdown stays closed', () => {
        const component = selectPage();
        component.disabled = true;

        return mount(SINGLE, [AppSelect], component).then((page) => {
            mounted = page;

            return userEvent.click(page.query('[data-test=button]')).then(() => {
                expect(page.query('[data-test=panel]').hidden).toBe(true);
            });
        });
    });

    it('the query filters the rows by group, hides the placeholder row, sets empty; closing clears it', () => {
        return mount(SINGLE, [AppSelect], selectPage()).then((page) => {
            mounted = page;
            const search = () => page.query<HTMLInputElement>('[data-test=search]');

            return openPanel(page).then(() => {
                return userEvent.fill(search(), 'an');
            }).then(() => {
                expect(textsOf(page, '[data-test=row]')).toEqual(['France', 'Germany', 'Japan']);
                expect(textsOf(page, '[data-test=group]')).toEqual(['Europe', 'Asia']);
                return userEvent.fill(search(), 'jap');
            }).then(() => {
                expect(textsOf(page, '[data-test=row]')).toEqual(['Japan']);
                expect(textsOf(page, '[data-test=group]')).toEqual(['Asia']);
                return userEvent.fill(search(), 'zzz');
            }).then(() => {
                expect(textsOf(page, '[data-test=row]')).toEqual([]);
                expect(page.host.querySelector('[data-test=empty]')).not.toBe(null);
                return userEvent.click(page.query('[data-test=outside]'));
            }).then(() => {
                return vi.waitFor(() => {
                    expect(page.query('[data-test=panel]').hidden).toBe(true);
                });
            }).then(() => {
                expect(search().value).toBe('');
                expect(textsOf(page, '[data-test=row]')).toEqual(['Choose', 'France', 'Germany', 'Japan', 'China']);
                expect(page.host.querySelector('[data-test=empty]')).toBe(null);
            });
        });
    });

    it('a new options array of the same content keeps the rendered rows; another content renders them again', () => {
        const component = selectPage();

        return mount(SINGLE, [AppSelect], component).then((page) => {
            mounted = page;
            const france = rowOf(page, 'France');

            component.options = COUNTRIES.map((option) => ({ ...option }));

            return settle(50).then(() => {
                expect(rowOf(page, 'France')).toBe(france);
                component.options = [...COUNTRIES, { value: 'it', label: 'Italy', group: 'Europe' }];
                return settle(50);
            }).then(() => {
                expect(textsOf(page, '[data-test=row]')).toEqual(['Choose', 'France', 'Germany', 'Italy', 'Japan', 'China']);
                expect(france.isConnected).toBe(false);
            });
        });
    });
});
