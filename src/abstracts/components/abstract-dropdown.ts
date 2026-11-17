import { bindable, BindingMode, INode, IPlatform, observable, resolve } from 'aurelia';
import { ITrapFocusService } from '../../services/trap-focus-service';

/**
 * An option of a dropdown: its value, its label, its group (the <optgroup> of a select), and disabled — shown, never
 * chosen.
 */
export interface IDropdownOption<T = string> {
    value: T;
    label: string;
    group?: string;
    disabled?: boolean;
}

/**
 * A row of the panel, as the template renders it: the option and its state. The value is null on the placeholder row.
 */
export interface IDropdownRow<T = string> {
    value: T | null;
    label: string;
    disabled: boolean;
    selected: boolean;
}

/**
 * The rows of a group, in the order of the options; without a group, one block of empty label.
 */
export interface IDropdownGroup<T = string> {
    label: string;
    rows: IDropdownRow<T>[];
}

/** A row and the group it belongs to. */
interface IDropdownEntry<T> {
    group: string;
    row: IDropdownRow<T>;
}

/**
 * The fundamentals of a dropdown (searchable, multiple), without markup — the data side of what the bleet-dropdown
 * attribute builds from a native select: the element that extends it gives its template, rendering groups (the rows
 * matching query, each with its state) and selection (the rows chosen: the label or the tags of its button). Its
 * button (ref="button") calls onClickToggle($event), its rows onClickItem($event, row), its tags onClickRemove($event,
 * row); its panel (ref="panel") is hidden while open is false, its search field (ref="search", value.bind="query") is
 * optional. A single choice sets value and closes the panel — with a placeholder, a first row sets it back to null —;
 * a multiple one toggles in values, the panel staying open. Open, the focus is trapped in the panel (ITrapFocusService):
 * Tab loops, the arrows move, Escape and a click outside close it; it opens on the search field, else on its selection.
 *
 * The rows are built once per set of options, and a choice changes their state IN PLACE: the rendered rows stay — the
 * row clicked is still in the panel when the click reaches the document (a click outside closes the panel), and the
 * focus trap keeps its rows. A list computed again with the same content is not a new set: the rows stay too.
 */
export abstract class AbstractDropdown<T = string> {
    @bindable options: IDropdownOption<T>[] = [];
    @bindable({ mode: BindingMode.twoWay }) value: T | null = null;
    @bindable({ mode: BindingMode.twoWay }) values: T[] = [];
    @bindable multiple: boolean = false;
    @bindable disabled: boolean = false;
    @bindable placeholder: string = '';

    public open: boolean = false;
    public groups: IDropdownGroup<T>[] = [];
    public selection: IDropdownRow<T>[] = [];
    public empty: boolean = false;

    protected button!: HTMLButtonElement;
    protected panel!: HTMLElement;
    protected search: HTMLInputElement | null = null;

    private entries: IDropdownEntry<T>[] = [];
    private placeholderRow: IDropdownRow<T> | null = null;
    /** The options the rows were built from, copied: what a new options array is compared with. */
    private built: IDropdownOption<T>[] = [];

    /** Observed: the search field sets it, the rows follow (queryChanged). */
    @observable public query: string = '';

    public constructor(
        private readonly element: HTMLElement = resolve(INode) as HTMLElement,
        private readonly p: IPlatform = resolve(IPlatform),
        private readonly trapFocusService: ITrapFocusService = resolve(ITrapFocusService),
    ) {}

    /** The rows built once all the bindables are bound: the *Changed only cover the later changes. */
    public bound(): void {
        this.build();
    }

    /** Detached open, the trap stops: its listeners leave the document. */
    public detaching(): Promise<unknown> {
        let stopped: Promise<unknown> = Promise.resolve();
        if (this.open === true) {
            stopped = this.trapFocusService.stop();
        }
        return stopped;
    }

    /**
     * A new options array rebuilds the rows only when its content differs from the one they were built from: a page
     * that computes its list again at each load (the same options, in a new array) would otherwise drop the rendered
     * rows — and the one that has the focus, the panel open in multiple choice: Escape could not close it any more.
     */
    public optionsChanged(): void {
        if (this.isBuiltFrom(this.options) === false) {
            this.build();
        }
    }

    public placeholderChanged(): void {
        this.build();
    }

    public valueChanged(): void {
        this.select();
    }

    public valuesChanged(): void {
        this.select();
    }

    public queryChanged(): void {
        this.filter();
    }

    /**
     * The button opens or closes the panel; a disabled dropdown stays closed.
     */
    public onClickToggle(event: Event): Promise<unknown> {
        let toggled: Promise<unknown> = Promise.resolve();
        event.preventDefault();
        if (this.open === true) {
            toggled = this.trapFocusService.stop();
        } else if (this.disabled === false) {
            toggled = this.openPanel();
        }
        return toggled;
    }

    /**
     * A row chosen: a disabled one is never taken.
     */
    public onClickItem(event: Event, row: IDropdownRow<T>): Promise<unknown> {
        let chosen: Promise<unknown> = Promise.resolve();
        event.preventDefault();
        if (row.disabled === false) {
            if (this.multiple === true) {
                this.values = row.selected === true
                    ? this.values.filter((value) => {
                        return value !== row.value;
                    })
                    : [...this.values, row.value as T];
            } else {
                this.value = row.value;
                chosen = this.trapFocusService.stop();
            }
        }
        return chosen;
    }

    /**
     * A tag removed, without opening the panel.
     */
    public onClickRemove(event: Event, row: IDropdownRow<T>): void {
        event.preventDefault();
        event.stopPropagation();
        this.values = this.values.filter((value) => {
            return value !== row.value;
        });
    }

    /**
     * The panel opens on its selection, not on its first row: once shown, the selected row is scrolled into view —
     * `nearest` scrolls the panel only, never the page.
     *
     * The panel itself comes into view first: at the bottom of a dialog it opens under the edge of the screen, and
     * stayed there until the reader scrolled the dialog.
     */
    private openPanel(): Promise<unknown> {
        const initialFocus = this.search ?? this.panel.querySelector<HTMLElement>('[aria-selected="true"]') ?? undefined;
        this.open = true;
        return this.trapFocusService.start(this.button, this.panel, this.element, undefined, this.onStopTrapFocus, initialFocus)
            .then(() => {
                this.p.requestAnimationFrame(() => {
                    this.panel.scrollIntoView({ block: 'nearest' });
                    this.panel.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
                });
            });
    }

    private onStopTrapFocus = (): void => {
        this.open = false;
        this.query = '';
    };

    /**
     * The rows of the options, by group, and the placeholder row in single choice: built again when the options change.
     */
    private build(): void {
        this.placeholderRow = this.multiple === false && this.placeholder !== ''
            ? { value: null, label: this.placeholder, disabled: false, selected: false }
            : null;
        this.entries = this.options.map((option) => {
            return {
                group: option.group ?? '',
                row: { value: option.value, label: option.label, disabled: option.disabled === true, selected: false },
            };
        });
        this.built = this.options.map((option) => {
            return { value: option.value, label: option.label, group: option.group, disabled: option.disabled };
        });
        this.select();
        this.filter();
    }

    /**
     * Whether the rows were built from these options: the same length, and at each rank the same value, label, group
     * and disabled.
     */
    private isBuiltFrom(options: IDropdownOption<T>[]): boolean {
        return options.length === this.built.length && options.every((option, rank) => {
            const built = this.built[rank];
            return option.value === built.value
                && option.label === built.label
                && (option.group ?? '') === (built.group ?? '')
                && (option.disabled === true) === (built.disabled === true);
        });
    }

    /**
     * The state of each row, IN PLACE; the selection in the order of the options.
     */
    private select(): void {
        if (this.placeholderRow !== null) {
            this.placeholderRow.selected = this.value === null;
        }
        this.entries.forEach((entry) => {
            entry.row.selected = this.multiple === true ? this.values.includes(entry.row.value as T) : this.value === entry.row.value;
        });
        this.selection = this.entries.map((entry) => {
            return entry.row;
        }).filter((row) => {
            return row.selected === true;
        });
    }

    /**
     * The rows matching the query, by group, in the order the groups appear; the placeholder row first, without query.
     */
    private filter(): void {
        const query = this.query.toLowerCase().trim();
        const groups: IDropdownGroup<T>[] = [];

        if (this.placeholderRow !== null && query === '') {
            groups.push({ label: '', rows: [this.placeholderRow] });
        }
        this.entries.forEach((entry) => {
            if (query === '' || entry.row.label.toLowerCase().includes(query) === true) {
                const existing = groups.find((group) => {
                    return group.label === entry.group;
                });
                if (existing === undefined) {
                    groups.push({ label: entry.group, rows: [entry.row] });
                } else {
                    existing.rows.push(entry.row);
                }
            }
        });

        this.groups = groups;
        this.empty = query !== '' && groups.length === 0;
    }
}
