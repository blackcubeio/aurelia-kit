import {bindable, customAttribute, IDisposable, IEventAggregator, ILogger, INode, resolve} from "aurelia";
import {BadgeAction, BadgeStatus, Channels} from '../enums/event-aggregator';
import {IBadge, IBadgeStatus} from '../interfaces/event-aggregator';
import {isTargeted} from '../utils/targeting';

/**
 * Removable badge: a click on [data-badge=remove], or BadgeAction.Remove on Channels.Badge, removes the element and
 * announces BadgeStatus.Removed with the badge id on Channels.BadgeStatus.
 */
@customAttribute({ name: 'blak-badge', defaultProperty: 'id' })
export class BlakBadgeCustomAttribute
{
    private closeButton?: HTMLElement;
    private disposable?: IDisposable;
    @bindable id: string = '';
    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('blak-badge'),
        private readonly ea:IEventAggregator = resolve(IEventAggregator),
        private readonly element: HTMLButtonElement = resolve(INode) as HTMLButtonElement,
    ) {
        this.logger.trace('constructor')
    }

    public attached()
    {
        this.logger.trace('attached');
        this.disposable = this.ea.subscribe(Channels.Badge, this.onBadgeEvent);
        this.closeButton = this.element.querySelector('[data-badge=remove]') ?? undefined;
        this.closeButton?.addEventListener('click', this.onClickRemove);
    }

    public detaching()
    {
        this.logger.trace('detaching');
        this.disposable?.dispose();
        this.closeButton?.removeEventListener('click', this.onClickRemove);
    }

    private onClickRemove = (event: MouseEvent) => {
        this.logger.trace('onClickRemove', event);
        event.preventDefault();
        this.remove();
    }

    private onBadgeEvent = (data: IBadge) => {
        this.logger.trace('onBadgeEvent', data);
        if (data.action === BadgeAction.Remove && isTargeted(data.id, this.id) === true) {
            this.remove();
        }
    }

    /**
     * The element leaves the page; its subscription goes with it, so that a later Remove does not announce it again.
     */
    private remove()
    {
        this.disposable?.dispose();
        this.disposable = undefined;
        this.closeButton?.removeEventListener('click', this.onClickRemove);
        this.element.remove();
        this.ea.publish(Channels.BadgeStatus, <IBadgeStatus>{status: BadgeStatus.Removed, id: this.id});
    }
}
