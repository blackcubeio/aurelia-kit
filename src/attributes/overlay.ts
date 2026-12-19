import {bindable, customAttribute, IDisposable, IEventAggregator, ILogger, INode, IPlatform, resolve} from "aurelia";
import {Channels, OverlayAction, OverlayStatus} from '../enums/event-aggregator';
import {IOverlay, IOverlayStatus} from '../interfaces/event-aggregator';
import {ITransitionService} from '../services/transition-service';
import {setState} from '../utils/state-classes';
import {isTargeted} from '../utils/targeting';

/**
 * Backdrop of modals and drawers, rendered hidden by the PHP Bleet::overlay() helper.
 * Shown and hidden through the hidden attribute and data-overlay-show / data-overlay-hide. A click on it closes it; the
 * components that follow it (the menu) read its statuses.
 */
@customAttribute({name: 'blak-overlay', defaultProperty: 'id'})
export class BlakOverlayCustomAttribute {

    @bindable id: string = '';

    private disposable?: IDisposable;
    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('blak-overlay'),
        private readonly element: HTMLElement = resolve(INode) as HTMLElement,
        private readonly ea: IEventAggregator = resolve(IEventAggregator),
        private readonly p: IPlatform = resolve(IPlatform),
        private readonly transitionService: ITransitionService = resolve(ITransitionService),
    ) {
        this.logger.trace('constructor')
    }

    public attached()
    {
        this.logger.trace('attached');
        this.disposable = this.ea.subscribe(Channels.Overlay, this.onOverlayEvent);
        this.element.addEventListener('click', this.onClickOverlay);
    }

    public detaching()
    {
        this.logger.trace('detaching');
        this.element.removeEventListener('click', this.onClickOverlay);
        this.disposable?.dispose();
    }

    private toggle() {
        if (this.element.hidden === true) {
            this.open();
        } else {
            this.close();
        }
    }
    private open() {
        if (this.element.hidden === true) {
            this.logger.trace('open');
            this.transitionService.run(this.element, (element: HTMLElement) => {
                this.ea.publish(Channels.OverlayStatus, <IOverlayStatus>{status: OverlayStatus.Opening, id: this.id});
                element.hidden = false;
                this.p.requestAnimationFrame(() => {
                    setState(element, 'overlay', 'show');
                });
                this.logger.trace('open before()');
            }, (element: HTMLElement) => {
                this.ea.publish(Channels.OverlayStatus, <IOverlayStatus>{status: OverlayStatus.Opened, id: this.id});
                this.logger.trace('open after()');
            });
        }
    }
    private close() {
        if (this.element.hidden === false) {
            this.transitionService.run(this.element, (element: HTMLElement) => {
                this.ea.publish(Channels.OverlayStatus, <IOverlayStatus>{status: OverlayStatus.Closing, id: this.id});
                setState(element, 'overlay', 'hide');
                this.logger.trace('close before()');
            }, (element: HTMLElement) => {
                element.hidden = true;
                this.logger.trace('close after()');
                this.ea.publish(Channels.OverlayStatus, <IOverlayStatus>{status: OverlayStatus.Closed, id: this.id});
            });
        }
    }
    private onOverlayEvent = (data: IOverlay) => {
        if (isTargeted(data.id, this.id) === false) {
            this.logger.trace('onOverlayEvent for another overlay', data);
        } else if (data.action === OverlayAction.Open) {
            this.logger.trace('onOverlayEvent', data);
            this.open();
        } else if (data.action === OverlayAction.Close) {
            this.logger.trace('onOverlayEvent', data);
            this.close();
        } else if (data.action === OverlayAction.Toggle) {
            this.logger.trace('onOverlayEvent', data);
            this.toggle();
        } else {
            this.logger.trace('onOverlayEvent unhandled', data);
        }
    }
    private onClickOverlay = (event: MouseEvent) => {
        this.logger.trace('onClickOverlay', event);
        event.preventDefault();
        this.close();
    }

}
