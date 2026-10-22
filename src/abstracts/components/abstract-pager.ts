import { bindable, INode, observable, resolve } from 'aurelia';
import type { IPagination } from '@blackcube/aurelia-api';

/**
 * The DOM events of a pager, listened to by its page (bleet-page.trigger="onChangePage($event)").
 */
export enum PagerEvent {
    /** The user chose another page (IPagerDetail): the page writes it in its URL and reloads its list. */
    Change = 'bleet-page',
}

/**
 * The detail of PagerEvent.Change: the page the user chose.
 */
export interface IPagerDetail {
    page: number;
}

/** How many numbers the bar shows at most — the maxButtonCount of yii-bleet's Pager widget. */
enum PagerDefault {
    MaxButtonCount = 10,
}

/**
 * The fundamentals of a pager, without markup — yii-bleet's Pager widget (src/Widgets/Pager.php) in a SPA: the element
 * that extends it renders numbers (the window of pages around the current one), page, begin and end (the range shown);
 * its numbers and its previous / next buttons call onClickPage($event, number), a dropdown of the pages (a narrow
 * screen) binds selectedPage both ways. The pagination is @blackcube/aurelia-api's (IPagination), given as it is by
 * the page. A page chosen is ANNOUNCED: PagerEvent.Change on the host, the page in its detail (IPagerDetail) — the page
 * writes it in its URL and reloads its list, whose new pagination comes back here.
 */
export abstract class AbstractPager {
    @bindable pagination: IPagination = { limit: 0, currentPage: 1, totalPages: 1, totalCount: 0 };
    @bindable maxButtonCount: number = PagerDefault.MaxButtonCount;

    public page: number = 1;
    public numbers: number[] = [];
    public begin: number = 0;
    public end: number = 0;
    /** Observed: the dropdown of the pages sets it, the page follows (selectedPageChanged). */
    @observable public selectedPage: number | null = null;

    public constructor(
        private readonly element: HTMLElement = resolve(INode) as HTMLElement,
    ) {}

    public bound(): void {
        this.page = this.pagination.currentPage;
        this.refresh();
    }

    /** The list's new pagination: its page is the one shown. */
    public paginationChanged(): void {
        this.page = this.pagination.currentPage;
        this.refresh();
    }

    public selectedPageChanged(): void {
        if (this.selectedPage !== null) {
            this.go(this.selectedPage);
        }
    }

    public onClickPage(event: Event, number: number): void {
        event.preventDefault();
        this.go(number);
    }

    /** What the element adds once the pages are computed again — its options of the pages, for instance. */
    protected refreshed(): void {
    }

    /**
     * A page chosen — a number clicked, or the dropdown of the pages: announced when it is another one within the
     * bounds.
     */
    private go(number: number): void {
        if (number !== this.page && number >= 1 && number <= this.pagination.totalPages) {
            this.page = number;
            this.refresh();
            this.element.dispatchEvent(new CustomEvent<IPagerDetail>(PagerEvent.Change, { bubbles: true, detail: { page: number } }));
        }
    }

    /**
     * The window of the widget's getPageRange(): centred on the current page, pushed back at the end.
     */
    private refresh(): void {
        const { limit, totalPages, totalCount } = this.pagination;
        const offset = Math.floor(this.maxButtonCount / 2);
        let first = Math.max(1, this.page - offset);
        let last = first + this.maxButtonCount - 1;

        if (last > totalPages) {
            last = totalPages;
            first = Math.max(1, last - this.maxButtonCount + 1);
        }

        this.numbers = Array.from({ length: Math.max(0, last - first + 1) }, (_unused, rank) => {
            return first + rank;
        });
        this.selectedPage = this.page;
        this.begin = totalCount === 0 ? 0 : (this.page - 1) * limit + 1;
        this.end = Math.min(this.page * limit, totalCount);
        this.refreshed();
    }
}
