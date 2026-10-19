import {customAttribute, ILogger, INode, resolve} from "aurelia";
import {ITrapFocusService} from '../services/trap-focus-service';
import {setState} from '../utils/state-classes';

/**
 * Custom select rendered by the PHP Select widget: the native select stays the value holder,
 * [data-select=items] (hidden attribute) is filled from its options with the
 * [data-select=item-template] and [data-select=group-template] templates; the selected item
 * and its [data-select=item-check] get their data-select-show classes, the others their
 * data-select-hide classes.
 */
@customAttribute('bleet-select')
export class BleetSelectCustomAttribute {

    private select?: HTMLSelectElement;
    private button?: HTMLButtonElement;
    private buttonText?: HTMLElement;
    private optionTemplate?: HTMLTemplateElement;
    private groupTemplate?: HTMLTemplateElement;
    private itemsPlace?: HTMLElement;
    private selectObserver?: MutationObserver;

    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('bleet-select'),
        private readonly element: HTMLElement = resolve(INode) as HTMLElement,
        private readonly trapFocusService: ITrapFocusService = resolve(ITrapFocusService),
    ) {
        this.logger.trace('constructor')
    }

    public attaching()
    {
        this.logger.trace('attaching');
        this.select = this.element.querySelector('select') as HTMLSelectElement;
        this.button = this.element.querySelector('button') as HTMLButtonElement;
        this.buttonText = this.button.querySelector('[data-select=value]') as HTMLElement;
        this.optionTemplate = this.element.querySelector('[data-select=item-template]') as HTMLTemplateElement;
        this.groupTemplate = this.element.querySelector('[data-select=group-template]') as HTMLTemplateElement;
        this.itemsPlace = this.element.querySelector('[data-select=items]') as HTMLElement;
    }

    /**
     * The panel is rebuilt when the options of the native select change, inside an <optgroup> too (subtree).
     */
    public attached()
    {
        this.logger.trace('attached');
        if (!this.itemsPlace) {
            throw new Error('Items place element not found');
        }
        if (!this.itemsPlace.id) {
            this.itemsPlace.id = `data-select-items-${Math.random().toString(36).substring(2, 15)}`;
        }
        if (!this.select?.options) {
            throw new Error('Select options not found');
        }
        if (!this.optionTemplate) {
            throw new Error('Option template not found');
        }
        if (!this.button) {
            throw new Error('Button element not found');
        }
        if (!this.buttonText) {
            throw new Error('Button text element not found');
        }
        if (this.select.options.length > 0) {
            this.preparePanel();
        }
        this.selectObserver = new MutationObserver(() => {
            if (this.select && this.select.options.length > 0) {
                this.preparePanel();
            }
        });
        this.selectObserver.observe(this.select, { childList: true, subtree: true });

        this.button.ariaHasPopup = 'listbox';
        this.button.setAttribute('aria-controls', this.itemsPlace.id);
        this.itemsPlace.role = 'listbox';

        this.button?.addEventListener('click', this.onClickToggleMenu);
        this.itemsPlace?.addEventListener('click', this.onClickToggleItem);
        this.select.addEventListener('change', this.onSelectChange);
    }

    public detaching()
    {
        this.logger.trace('detaching');
        this.selectObserver?.disconnect();
        this.selectObserver = undefined;
        this.button?.removeEventListener('click', this.onClickToggleMenu);
        this.itemsPlace?.removeEventListener('click', this.onClickToggleItem);
        this.select?.removeEventListener('change', this.onSelectChange);
    }

    private onClickToggleMenu = (event: MouseEvent) => {
        this.logger.trace('onClick', event);
        event.preventDefault();
        if (this.select?.disabled) {
            return;
        }
        return this.toggleMenu();
    }

    private onStopTrapFocus = () => {
        this.logger.trace('onStopTrapFocus');
        this.itemsPlace!.hidden = true;
        return Promise.resolve();
    }

    private toggleMenu = () => {
        const isClosed = this.itemsPlace?.hidden;
        return new Promise((resolve) => {
            if (isClosed) {
                (this.button as HTMLButtonElement).ariaExpanded = 'true';

                const selectedOption = this.itemsPlace?.querySelector('[aria-selected="true"]') as HTMLElement;

                return this.trapFocusService.start(
                    this.button as HTMLButtonElement,
                    this.itemsPlace as HTMLElement,
                    this.element,
                    undefined,
                    this.onStopTrapFocus,
                    selectedOption // Pass selected option as initial focus
                )
                    .then(() => {
                        this.logger.trace('toggleMenu opened');
                        this.itemsPlace!.hidden = false;
                        resolve(void 0);
                    });
            } else {
                (this.button as HTMLButtonElement).ariaExpanded = 'false';
                return this.trapFocusService.stop()
                    .then(() => {
                        this.logger.trace('toggleMenu closed');
                        this.itemsPlace!.hidden = true;
                        resolve(void 0);
                    });
            }
        });
    }

    private onClickToggleItem = (event: MouseEvent) => {
        this.logger.trace('onClickItem', event);
        event.preventDefault();
        const element = (event.target as HTMLElement).closest('[data-value]') as HTMLElement;

        Array.from((this.select as HTMLSelectElement).options).forEach((option) => {
            option.selected = option.value == element.dataset.value;
        });

        this.select?.dispatchEvent(new Event('change', { bubbles: true }));

        this.synchSelect();
    }

    private synchSelect() {
        this.swapItemClasses();

        return this.toggleMenu();
    }

    /**
     * A value set on the native select by the page (programmatic change followed by a change event) is shown too.
     */
    private onSelectChange = () => {
        this.swapItemClasses();
    }

    private swapItemClasses() {
        Array.from((this.select as HTMLSelectElement).options).forEach((option) => {
            const item = this.itemsPlace?.querySelector(`[data-value="${CSS.escape(option.value)}"]`) as HTMLElement;
            if (!item) return;

            const checkmark = item.querySelector('[data-select=item-check]') as HTMLElement | null;

            if (option.selected) {
                setState(item, 'select', 'show');
                if (checkmark) {
                    setState(checkmark, 'select', 'show');
                }

                item.setAttribute('aria-selected', 'true');
                this.button?.setAttribute('aria-activedescendant', item.id);

                (this.buttonText as HTMLElement).innerHTML = option.innerHTML;
            } else {
                setState(item, 'select', 'hide');
                if (checkmark) {
                    setState(checkmark, 'select', 'hide');
                }

                item.setAttribute('aria-selected', 'false');
            }
        });
    }
    private preparePanel() {
        this.logger.trace('preparePanel');
        if (!this.select) {
            throw new Error('Select element not found');
        }
        this.itemsPlace?.querySelectorAll('button, [data-select=group]').forEach((child) => child.remove());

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

    private appendOption(option: HTMLOptionElement) {
        const item = (this.optionTemplate as HTMLTemplateElement).content.cloneNode(true) as DocumentFragment;
        const button = item.querySelector('button') as HTMLButtonElement;

        button.role = 'option';
        button.id = `bleet-option-${option.value}-${Math.random().toString(36).substring(2, 9)}`;

        const itemText = item.querySelector('[data-select=item-text]') as HTMLElement;
        const itemValue = item.querySelector('[data-value]') as HTMLElement;
        itemValue.dataset.value = option.value;
        itemText.innerHTML = option.innerHTML;

        this.itemsPlace?.append(item);
    }

    private appendGroupHeader(label: string) {
        if (!this.groupTemplate) return;
        const fragment = this.groupTemplate.content.cloneNode(true) as DocumentFragment;
        const groupLabel = fragment.querySelector('[data-select=group-label]') as HTMLElement | null;
        if (groupLabel) {
            groupLabel.textContent = label;
        }
        this.itemsPlace?.append(fragment);
    }
}