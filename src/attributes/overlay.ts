import {customAttribute, IDisposable, IEventAggregator, ILogger, INode, IPlatform, resolve} from "aurelia";
import {Channels, OverlayAction, OverlayStatus} from '../enums/event-aggregator';
import {IOverlay, IOverlayStatus} from '../interfaces/event-aggregator';
import {ITransitionService} from '../services/transition-service';
import {setState} from '../utils/state-classes';

/**
 * Backdrop of modals and drawers, rendered hidden by the PHP Bleet::overlay() helper.
 * Shown and hidden through the hidden attribute and data-overlay-show / data-overlay-hide.
 */
@customAttribute('bleet-overlay')
export class BleetOverlayCustomAttribute {

    private disposable?: IDisposable;
    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('bleet-overlay'),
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

    private toggle(fromOverlay: boolean = false) {
        if (this.element.hidden === true) {
            this.open(fromOverlay);
        } else {
            this.close(fromOverlay);
        }
    }
    private open(fromOverlay: boolean = false) {
        if (this.element.hidden === true) {
            this.logger.trace('open');
            this.transitionService.run(this.element, (element: HTMLElement) => {
                if (fromOverlay === true) {
                    this.ea.publish(Channels.Overlay, <IOverlay>{action: OverlayAction.Open});
                }
                this.ea.publish(Channels.OverlayStatus, <IOverlayStatus>{status: OverlayStatus.Opening});
                element.hidden = false;
                this.p.requestAnimationFrame(() => {
                    setState(element, 'overlay', 'show');
                });
                this.logger.trace('open before()');
            }, (element: HTMLElement) => {
                this.ea.publish(Channels.OverlayStatus, <IOverlayStatus>{status: OverlayStatus.Opened});
                this.logger.trace('open after()');
            });
        }
    }
    private close(fromOverlay: boolean = false) {
        if (this.element.hidden === false) {
            this.transitionService.run(this.element, (element: HTMLElement) => {
                if (fromOverlay === true) {
                    this.ea.publish(Channels.Overlay, <IOverlay>{action: OverlayAction.Close});
                }
                this.ea.publish(Channels.OverlayStatus, <IOverlayStatus>{status: OverlayStatus.Closing});
                setState(element, 'overlay', 'hide');
                this.logger.trace('close before()');
            }, (element: HTMLElement) => {
                element.hidden = true;
                this.logger.trace('close after()');
                this.ea.publish(Channels.OverlayStatus, <IOverlayStatus>{status: OverlayStatus.Closed});
            });
        }
    }
    private onOverlayEvent = (data: IOverlay) => {
        if (data.action === OverlayAction.Open) {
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
        this.close(true);
    }

}
