import {bindable, customAttribute, IDisposable, IEventAggregator, ILogger, INode, IPlatform, resolve} from 'aurelia';
import {Channels, PopoverAction, PopoverStatus} from '../enums/event-aggregator';
import {IPopover, IPopoverStatus} from '../interfaces/event-aggregator';
import {setState} from '../utils/state-classes';

/**
 * Popover positioned next to the rectangle given by its trigger; shown and hidden with
 * data-popover-show / data-popover-hide of its markup.
 */
@customAttribute({name: 'bleet-popover', defaultProperty: 'id'})
export class BleetPopoverCustomAttribute {
    @bindable id: string = '';

    private isOpen: boolean = false;
    private subscription: IDisposable | null = null;

    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('bleet-popover'),
        private readonly element: HTMLElement = resolve(INode) as HTMLElement,
        private readonly ea: IEventAggregator = resolve(IEventAggregator),
        private readonly p: IPlatform = resolve(IPlatform),
    ) {
        this.logger.trace('constructor');
    }

    public attaching(): void {
        this.logger.trace('attaching');
        this.subscription = this.ea.subscribe(Channels.Popover, this.onPopover);
    }

    public attached(): void {
        this.logger.trace('attached');
    }

    public detaching(): void {
        this.logger.trace('detaching');
        this.subscription?.dispose();
    }

    public dispose() {
        this.logger.trace('dispose');
        this.subscription?.dispose();
    }

    private onPopover = (payload: IPopover) => {
        if (payload.id === this.id) {
            switch (payload.action) {
                case PopoverAction.Open:
                    this.open(payload.rect);
                    break;
                case PopoverAction.Close:
                    this.close();
                    break;
                case PopoverAction.Toggle:
                    if (this.isOpen === true) {
                        this.close();
                    } else {
                        this.open(payload.rect);
                    }
                    break;
                default:
                    this.logger.trace('onPopover unhandled', payload);
                    break;
            }
        }
    };

    private open(rect?: DOMRect) {
        this.isOpen = true;
        setState(this.element, 'popover', 'show');
        if (rect !== undefined && rect !== null) {
            this.positionAt(rect);
        }
        this.ea.publish(Channels.PopoverStatus, <IPopoverStatus>{
            status: PopoverStatus.Opened,
            id: this.id,
        });
    }

    private close() {
        this.isOpen = false;
        setState(this.element, 'popover', 'hide');
        this.ea.publish(Channels.PopoverStatus, <IPopoverStatus>{
            status: PopoverStatus.Closed,
            id: this.id,
        });
    }

    private positionAt(rect: DOMRect) {
        this.element.style.visibility = 'hidden';
        this.element.style.display = 'block';

        const popoverRect = this.element.getBoundingClientRect();

        let top = rect.top - popoverRect.height - 10;
        let left = rect.left + (rect.width / 2) - (popoverRect.width / 2);

        if (top < 4) {
            top = rect.bottom + 10;
        }

        if (left < 4) {
            left = 4;
        }
        if (left + popoverRect.width > this.p.window.innerWidth - 4) {
            left = this.p.window.innerWidth - popoverRect.width - 4;
        }

        this.element.style.top = `${top}px`;
        this.element.style.left = `${left}px`;
        this.element.style.visibility = '';
        this.element.style.display = '';
    }
}
