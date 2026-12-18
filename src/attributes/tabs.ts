import {customAttribute, ILogger, INode, IPlatform, resolve} from "aurelia";

/**
 * Tabs rendered by the PHP Tabs widget: [data-tabs=tab-N] buttons and the [data-tabs=select]
 * mobile select switch the [data-tabs=panel-N] panels (hidden attribute); button classes are
 * copied from the active and inactive buttons of the markup.
 */
@customAttribute('bleet-tabs')
export class BleetTabsCustomAttribute {

    private activeClasses: string = '';
    private inactiveClasses: string = '';
    private select?: HTMLSelectElement;
    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('bleet-tabs'),
        private readonly element: HTMLElement = resolve(INode) as HTMLElement,
        private readonly p: IPlatform = resolve(IPlatform),
    ) {
        this.logger.trace('constructor')
    }

    public attaching()
    {
        this.logger.trace('attaching');
        const activeButton = this.element.querySelector('[data-tabs^="tab-"][aria-selected="true"]');
        const inactiveButton = this.element.querySelector('[data-tabs^="tab-"][aria-selected="false"]');

        this.activeClasses = activeButton !== null ? activeButton.className : '';
        this.inactiveClasses = inactiveButton !== null ? inactiveButton.className : '';

        this.select = this.element.querySelector('select') as HTMLSelectElement;
    }

    public attached()
    {
        this.logger.trace('attached');
        this.element.querySelectorAll('[data-tabs^="tab-"]').forEach((button: Element) => {
            button.addEventListener('click', this.onClickTab);
        });

        if (this.select !== undefined && this.select !== null) {
            this.select.addEventListener('change', this.onChangeSelect);
        }
    }

    public detaching()
    {
        this.logger.trace('detaching');
        this.element.querySelectorAll('[data-tabs^="tab-"]').forEach((button: Element) => {
            button.removeEventListener('click', this.onClickTab);
        });

        if (this.select !== undefined && this.select !== null) {
            this.select.removeEventListener('change', this.onChangeSelect);
        }
    }

    private onClickTab = (event: Event) => {
        this.logger.trace('onClickTab', event);
        event.preventDefault();
        const tabIndex = this.indexOf((event.currentTarget as HTMLElement).getAttribute('data-tabs'), 'tab-');

        this.element.querySelectorAll('[data-tabs^="tab-"]').forEach((button: Element) => {
            const buttonTabIndex = this.indexOf(button.getAttribute('data-tabs'), 'tab-');
            if (buttonTabIndex === tabIndex) {
                button.setAttribute('aria-selected', 'true');
                button.className = this.activeClasses;
            } else {
                button.setAttribute('aria-selected', 'false');
                button.className = this.inactiveClasses;
            }
        });

        this.element.querySelectorAll('[data-tabs^="panel-"]').forEach((panel: Element) => {
            const panelIndex = this.indexOf(panel.getAttribute('data-tabs'), 'panel-');
            if (panelIndex === tabIndex) {
                (panel as HTMLElement).hidden = false;
                panel.setAttribute('aria-hidden', 'false');
            } else {
                (panel as HTMLElement).hidden = true;
                panel.setAttribute('aria-hidden', 'true');
            }
        });

        if (this.select !== undefined && this.select !== null && this.select.value !== tabIndex) {
            this.select.value = tabIndex;
            this.select.dispatchEvent(new Event('change', { bubbles: true }));
        }
    }

    private onChangeSelect = (event: Event) => {
        this.logger.trace('onChangeSelect', event);
        const tabIndex = this.select?.value;
        const button = this.element.querySelector(`[data-tabs="tab-${tabIndex}"]`) as HTMLElement | null;

        if (button !== null) {
            button.click();
        }
    }

    /**
     * The index of a data-tabs value (tab-N, panel-N): '0' when the attribute is missing or holds the prefix alone.
     */
    private indexOf(attribute: string | null, prefix: string): string {
        let index = '0';
        if (attribute !== null && attribute.replace(prefix, '') !== '') {
            index = attribute.replace(prefix, '');
        }
        return index;
    }
}