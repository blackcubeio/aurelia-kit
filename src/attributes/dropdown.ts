import {customAttribute, ILogger, INode, IPlatform, resolve} from "aurelia";
import {ITrapFocusService} from '../services/trap-focus-service';
import {setState} from '../utils/state-classes';

/**
 * Advanced select rendered by the PHP Select widget (searchable, multiple, with tags): the native select stays the
 * value holder, [data-dropdown=items] (hidden attribute) is filled from its options with the
 * [data-dropdown=item-template] and [data-dropdown=group-template] templates. The selected items and their
 * [data-dropdown=item-check] get their data-dropdown-show classes, the others their data-dropdown-hide classes; a
 * disabled option gets the data-dropdown-disabled classes of its item. [data-dropdown=search] filters the items
 * (hidden attribute) and shows [data-dropdown=empty] when nothing matches.
 */
@customAttribute('blak-dropdown')
export class BlakDropdownCustomAttribute {

    private select?: HTMLSelectElement;
    private button?: HTMLButtonElement;
    private buttonText?: HTMLElement;
    private optionTemplate?: HTMLTemplateElement;
    private countTemplate: HTMLTemplateElement | null = null;
    private groupTemplate?: HTMLTemplateElement;
    private tagTemplate?: HTMLTemplateElement;
    private tagsContainer?: HTMLElement;
    private placeholder?: HTMLElement;
    private itemsPlace?: HTMLElement;
    private itemsContainer?: HTMLElement;
    private searchInput?: HTMLInputElement;
    private emptyMessage?: HTMLElement;
    private isMultiple: boolean = false;
    private withTags: boolean = false;
    private selectObserver?: MutationObserver;

    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('blak-dropdown'),
        private readonly element: HTMLElement = resolve(INode) as HTMLElement,
        private readonly trapFocusService: ITrapFocusService = resolve(ITrapFocusService),
        private readonly p: IPlatform = resolve(IPlatform),
    ) {
        this.logger.trace('constructor')
    }

    public attaching()
    {
        this.logger.trace('attaching');
        this.select = this.element.querySelector('select') as HTMLSelectElement;
        this.button = this.element.querySelector('button') as HTMLButtonElement;
        this.buttonText = this.button.querySelector('[data-dropdown=value]') as HTMLElement;
        this.tagsContainer = this.button.querySelector('[data-dropdown=tags]') as HTMLElement;
        this.placeholder = this.button.querySelector('[data-dropdown=placeholder]') as HTMLElement;
        this.optionTemplate = this.element.querySelector('[data-dropdown=item-template]') as HTMLTemplateElement;
        this.groupTemplate = this.element.querySelector('[data-dropdown=group-template]') as HTMLTemplateElement;
        this.tagTemplate = this.element.querySelector('[data-dropdown=tag-template]') as HTMLTemplateElement;
        this.itemsPlace = this.element.querySelector('[data-dropdown=items]') as HTMLElement;
        this.itemsContainer = this.element.querySelector('[data-dropdown=items-container]') as HTMLElement;
        this.searchInput = this.element.querySelector('[data-dropdown=search]') as HTMLInputElement;
        this.emptyMessage = this.element.querySelector('[data-dropdown=empty]') as HTMLElement;
        this.countTemplate = this.element.querySelector('template[data-dropdown=count]');
        this.isMultiple = this.select !== undefined && this.select !== null ? this.select.multiple : false;
        this.withTags = this.tagTemplate !== null;
    }

    /**
     * The panel is rebuilt when the options of the native select change, inside an <optgroup> too (subtree).
     */
    public attached()
    {
        this.logger.trace('attached');
        if (this.itemsPlace === undefined || this.itemsPlace === null) {
            throw new Error('Items place element not found');
        }
        if (this.itemsPlace.id === '') {
            this.itemsPlace.id = `data-dropdown-items-${Math.random().toString(36).substring(2, 15)}`;
        }
        if (this.select === undefined || this.select === null) {
            throw new Error('Select options not found');
        }
        if (this.optionTemplate === undefined || this.optionTemplate === null) {
            throw new Error('Option template not found');
        }
        if (this.button === undefined || this.button === null) {
            throw new Error('Button element not found');
        }
        if ((this.buttonText === undefined || this.buttonText === null) && (this.tagsContainer === undefined || this.tagsContainer === null)) {
            throw new Error('Button text or tags container element not found');
        }
        if (this.select.options.length > 0) {
            this.preparePanel();
        }
        this.selectObserver = new MutationObserver(() => {
            if (this.select !== undefined && this.select !== null && this.select.options.length > 0) {
                this.preparePanel();
            }
        });
        this.selectObserver.observe(this.select, { childList: true, subtree: true });

        this.button.ariaHasPopup = 'listbox';
        this.button.setAttribute('aria-controls', this.itemsPlace.id);
        this.itemsPlace.role = 'listbox';

        this.button?.addEventListener('click', this.onClickToggleMenu);
        this.itemsPlace?.addEventListener('click', this.onClickToggleItem);
        this.searchInput?.addEventListener('input', this.onSearchInput);
        this.select.addEventListener('change', this.onSelectChange);

        if (this.withTags === true) {
            this.tagsContainer?.addEventListener('click', this.onClickRemoveTag);
        }
    }

    public detaching()
    {
        this.logger.trace('detaching');
        this.selectObserver?.disconnect();
        this.selectObserver = undefined;
        this.button?.removeEventListener('click', this.onClickToggleMenu);
        this.itemsPlace?.removeEventListener('click', this.onClickToggleItem);
        this.searchInput?.removeEventListener('input', this.onSearchInput);
        this.select?.removeEventListener('change', this.onSelectChange);
        if (this.withTags === true) {
            this.tagsContainer?.removeEventListener('click', this.onClickRemoveTag);
        }
    }

    private onClickToggleMenu = (event: MouseEvent) => {
        this.logger.trace('onClick', event);
        let toggled: Promise<unknown> = Promise.resolve();
        if ((event.target as HTMLElement).closest('[data-dropdown=tag-remove]') === null) {
            event.preventDefault();
            if (this.select?.disabled !== true) {
                toggled = this.toggleMenu();
            }
        }
        return toggled;
    }

    /**
     * A value set on the native select by the page (programmatic change followed by a change event) is shown too.
     */
    private onSelectChange = () => {
        this.swapItemClasses();
    }

    private onClickRemoveTag = (event: MouseEvent) => {
        const removeButton = (event.target as HTMLElement).closest('[data-dropdown=tag-remove]');
        if (removeButton !== null) {
            event.preventDefault();
            event.stopPropagation();

            const tagElement = removeButton.closest('[data-tag-value]') as HTMLElement | null;
            if (tagElement !== null) {
                const value = tagElement.dataset.tagValue;

                Array.from((this.select as HTMLSelectElement).options).forEach((option) => {
                    if (option.value === value) {
                        option.selected = false;
                    }
                });

                this.select?.dispatchEvent(new Event('change', { bubbles: true }));

                this.swapItemClasses();
                this.updateDisplay();
            }
        }
    }

    private onStopTrapFocus = () => {
        this.logger.trace('onStopTrapFocus');
        (this.button as HTMLButtonElement).ariaExpanded = 'false';
        this.itemsPlace!.hidden = true;
        if (this.searchInput !== undefined && this.searchInput !== null) {
            this.searchInput.value = '';
            this.filterItems('');
        }
        return Promise.resolve();
    }

    /**
     * The panel opens on its SELECTION, not on its first item: once the panel is shown (a hidden element has no
     * geometry), the selected item is scrolled into view — `nearest` scrolls the panel only when the item is out of
     * sight, and never the page. Without it, with a search field taking the focus, the current value of a long list
     * stayed below the fold.
     *
     * The panel itself comes into view first: at the bottom of a dialog it opens under the edge of the screen, and
     * stayed there until the reader scrolled the dialog.
     */
    private toggleMenu = (): Promise<unknown> => {
        const isClosed = this.itemsPlace?.hidden;
        let toggled: Promise<unknown>;
        if (isClosed === true) {
            (this.button as HTMLButtonElement).ariaExpanded = 'true';

            let initialFocus: HTMLElement | undefined = undefined;
            if (this.searchInput !== undefined && this.searchInput !== null) {
                initialFocus = this.searchInput;
            } else {
                const selectedItem = this.itemsPlace?.querySelector<HTMLElement>('[aria-selected="true"]');
                if (selectedItem !== undefined && selectedItem !== null) {
                    initialFocus = selectedItem;
                }
            }

            toggled = this.trapFocusService.start(
                this.button as HTMLButtonElement,
                this.itemsPlace as HTMLElement,
                this.element,
                undefined,
                this.onStopTrapFocus,
                initialFocus
            )
                .then(() => {
                    this.logger.trace('toggleMenu opened');
                    this.itemsPlace!.hidden = false;
                    this.itemsPlace!.scrollIntoView({ block: 'nearest' });
                    (this.itemsPlace?.querySelector('[aria-selected="true"]') as HTMLElement | null)
                        ?.scrollIntoView({ block: 'nearest' });
                });
        } else {
            (this.button as HTMLButtonElement).ariaExpanded = 'false';
            toggled = this.trapFocusService.stop()
                .then(() => {
                    this.logger.trace('toggleMenu closed');
                    this.itemsPlace!.hidden = true;
                });
        }
        return toggled;
    }

    /**
     * A disabled option is shown but never chosen: the native <option disabled> is the source of truth.
     */
    private onClickToggleItem = (event: MouseEvent) => {
        this.logger.trace('onClickItem', event);
        event.preventDefault();
        const element = (event.target as HTMLElement).closest('[data-value]') as HTMLElement | null;
        let chosen: Promise<unknown> = Promise.resolve();
        if (element !== null && element.getAttribute('aria-disabled') !== 'true') {
            const clickedValue = element.dataset.value;

            if (this.isMultiple === true) {
                Array.from((this.select as HTMLSelectElement).options).forEach((option) => {
                    if (option.value === clickedValue) {
                        option.selected = option.selected === false;
                    }
                });

                this.select?.dispatchEvent(new Event('change', { bubbles: true }));

                this.swapItemClasses();
                this.updateDisplay();
            } else {
                Array.from((this.select as HTMLSelectElement).options).forEach((option) => {
                    option.selected = option.value === clickedValue;
                });

                this.select?.dispatchEvent(new Event('change', { bubbles: true }));

                chosen = this.synchSelect();
            }
        }
        return chosen;
    }

    private onSearchInput = (event: Event) => {
        const query = (event.target as HTMLInputElement).value;
        this.filterItems(query);
    }

    private filterItems(query: string) {
        const normalizedQuery = query.toLowerCase().trim();
        let visibleCount = 0;

        this.itemsContainer?.querySelectorAll('[data-value]').forEach((item) => {
            const itemText = item.querySelector('[data-dropdown=item-text]');
            const text = itemText !== null && itemText.textContent !== null ? itemText.textContent.toLowerCase() : '';
            const isVisible = normalizedQuery === '' || text.includes(normalizedQuery) === true;

            (item as HTMLElement).hidden = isVisible === false;
            if (isVisible === true) {
                visibleCount++;
            }
        });

        if (this.emptyMessage !== undefined && this.emptyMessage !== null) {
            this.emptyMessage.hidden = (visibleCount === 0 && normalizedQuery !== '') === false;
        }

        this.updateGroupVisibility();
    }

    /**
     * A group is hidden when no item follows it, up to the next group, is visible.
     */
    private updateGroupVisibility() {
        if (this.itemsContainer !== undefined && this.itemsContainer !== null) {
            const groups = this.itemsContainer.querySelectorAll('[data-dropdown=group]');
            groups.forEach((group) => {
                let hasVisible = false;
                let sibling = group.nextElementSibling;
                while (hasVisible === false && sibling !== null && sibling.matches('[data-dropdown=group]') === false) {
                    if ((sibling as HTMLElement).hidden === false) {
                        hasVisible = true;
                    }
                    sibling = sibling.nextElementSibling;
                }
                (group as HTMLElement).hidden = hasVisible === false;
            });
        }
    }

    private synchSelect() {
        this.swapItemClasses();

        return this.toggleMenu();
    }

    private updateDisplay() {
        if (this.withTags === true) {
            this.updateTags();
        } else {
            this.updateButtonText();
        }
    }

    /**
     * Several options selected without tags: the text of template[data-dropdown=count] with {count} replaced, given
     * by the application, else the number alone.
     */
    private updateButtonText() {
        const selectedOptions = Array.from((this.select as HTMLSelectElement).options).filter(opt => opt.selected);

        if (selectedOptions.length === 0) {
            const placeholder = Array.from((this.select as HTMLSelectElement).options).find(opt => opt.value === '');
            (this.buttonText as HTMLElement).innerHTML = placeholder !== undefined ? placeholder.innerHTML : '';
        } else if (selectedOptions.length === 1) {
            (this.buttonText as HTMLElement).innerHTML = selectedOptions[0].innerHTML;
        } else {
            const count = String(selectedOptions.length);
            const text = this.countTemplate !== null ? (this.countTemplate.content.textContent ?? '').replace('{count}', count) : count;
            (this.buttonText as HTMLElement).textContent = text;
        }
    }

    private updateTags() {
        const tagsContainer = this.tagsContainer;
        const tagTemplate = this.tagTemplate;
        if (tagsContainer !== undefined && tagsContainer !== null && tagTemplate !== undefined && tagTemplate !== null) {
            const selectedOptions = Array.from((this.select as HTMLSelectElement).options).filter(opt => opt.selected === true && opt.value !== '');

            tagsContainer.querySelectorAll('[data-tag-value]').forEach(tag => tag.remove());

            if (this.placeholder !== undefined && this.placeholder !== null) {
                this.placeholder.hidden = selectedOptions.length > 0;
            }

            selectedOptions.forEach((option) => {
                const tagFragment = tagTemplate.content.cloneNode(true) as DocumentFragment;
                const tagElement = tagFragment.querySelector('[data-tag-value]') as HTMLElement;
                const tagText = tagFragment.querySelector('[data-dropdown=tag-text]') as HTMLElement;

                tagElement.dataset.tagValue = option.value;
                tagText.textContent = option.textContent;

                tagsContainer.appendChild(tagFragment);
            });
        }
    }

    private swapItemClasses() {
        Array.from((this.select as HTMLSelectElement).options).forEach((option) => {
            const item = this.itemsContainer?.querySelector(`[data-value="${this.p.window.CSS.escape(option.value)}"]`) as HTMLElement | null | undefined;
            if (item !== undefined && item !== null) {
                const checkmark = item.querySelector('[data-dropdown=item-check]') as HTMLElement | null;

                if (option.selected === true) {
                    setState(item, 'dropdown', 'show');
                    if (checkmark !== null) {
                        setState(checkmark, 'dropdown', 'show');
                    }

                    item.setAttribute('aria-selected', 'true');
                    this.button?.setAttribute('aria-activedescendant', item.id);
                } else {
                    setState(item, 'dropdown', 'hide');
                    if (checkmark !== null) {
                        setState(checkmark, 'dropdown', 'hide');
                    }

                    item.setAttribute('aria-selected', 'false');
                }
            }
        });

        this.updateDisplay();
    }

    private preparePanel() {
        this.logger.trace('preparePanel');
        if (this.select === undefined || this.select === null) {
            throw new Error('Select element not found');
        }
        if (this.itemsContainer !== undefined && this.itemsContainer !== null) {
            this.itemsContainer.innerHTML = '';
        }

        Array.from(this.select.children).forEach((child) => {
            if (child.tagName === 'OPTGROUP') {
                const groupedOptions = Array.from(child.children).filter((c) => c.tagName === 'OPTION');
                if (groupedOptions.length > 0) {
                    this.appendGroupHeader((child as HTMLOptGroupElement).label);
                    groupedOptions.forEach((o) => this.appendOption(o as HTMLOptionElement));
                }
            } else if (child.tagName === 'OPTION') {
                this.appendOption(child as HTMLOptionElement);
            }
        });

        this.swapItemClasses();
    }

    /**
     * An <option disabled> gives an item that stays visible (the reader knows it exists) but cannot be taken: no
     * click, no focus, and the classes the template declares for that state (data-dropdown-disabled).
     */
    private appendOption(option: HTMLOptionElement) {
        const item = (this.optionTemplate as HTMLTemplateElement).content.cloneNode(true) as DocumentFragment;
        const button = item.querySelector('button') as HTMLButtonElement;

        button.role = 'option';
        button.id = `blak-option-${option.value}-${Math.random().toString(36).substring(2, 9)}`;

        const itemText = item.querySelector('[data-dropdown=item-text]') as HTMLElement;
        const itemValue = item.querySelector('[data-value]') as HTMLElement;
        itemValue.dataset.value = option.value;
        itemText.innerHTML = option.innerHTML;

        if (option.disabled === true) {
            button.disabled = true;
            button.setAttribute('aria-disabled', 'true');
            const disabledClasses = (button.getAttribute('data-dropdown-disabled') ?? '').split(' ').filter((c) => c !== '');
            button.classList.add(...disabledClasses);
        }

        this.itemsContainer?.append(item);
    }

    private appendGroupHeader(label: string) {
        if (this.groupTemplate !== undefined && this.groupTemplate !== null) {
            const fragment = this.groupTemplate.content.cloneNode(true) as DocumentFragment;
            const groupLabel = fragment.querySelector('[data-dropdown=group-label]') as HTMLElement | null;
            if (groupLabel !== null) {
                groupLabel.textContent = label;
            }
            this.itemsContainer?.append(fragment);
        }
    }
}
