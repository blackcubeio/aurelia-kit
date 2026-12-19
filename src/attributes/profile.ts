import {bindable, customAttribute, IDisposable, IEventAggregator, ILogger, INode, IPlatform, resolve} from "aurelia";
import {Channels, ProfileAction, ProfileStatus} from '../enums/event-aggregator';
import {IProfile, IProfileStatus} from '../interfaces/event-aggregator';
import {ITransitionService} from '../services/transition-service';
import {ITrapFocusService} from '../services/trap-focus-service';
import {setState} from '../utils/state-classes';
import {isTargeted} from '../utils/targeting';

/**
 * Profile menu rendered by the PHP Profile widget: [data-profile=toggle] opens the
 * [data-profile=panel] (hidden attribute, then data-profile-show / data-profile-hide classes
 * of the panel) and traps the focus while it is open.
 */
@customAttribute({ name: 'blak-profile', defaultProperty: 'id' })
export class BlakProfileCustomAttribute
{

    @bindable id: string = '';
    private disposable?: IDisposable;
    private toggleButton?: HTMLButtonElement;
    private panel?: HTMLDivElement;
    private isOpen: boolean = false;

    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('blak-profile'),
        private readonly ea: IEventAggregator = resolve(IEventAggregator),
        private readonly element: HTMLElement = resolve(INode) as HTMLElement,
        private readonly transitionService: ITransitionService = resolve(ITransitionService),
        private readonly p: IPlatform = resolve(IPlatform),
        private readonly trapFocusService: ITrapFocusService = resolve(ITrapFocusService),
    ) {
        this.logger.trace('constructor')
    }

    public attaching()
    {
        this.logger.trace('attaching');
        this.toggleButton = this.element.querySelector('[data-profile=toggle]') as HTMLButtonElement;
        this.panel = this.element.querySelector('[data-profile=panel]') as HTMLDivElement;
    }

    public attached()
    {
        this.logger.trace('attached');
        this.disposable = this.ea.subscribe(Channels.Profile, this.onProfileEvent);
        this.toggleButton?.addEventListener('click', this.onClickToggle);
    }

    public detaching()
    {
        this.logger.trace('detaching');
        this.toggleButton?.removeEventListener('click', this.onClickToggle);
        if (this.isOpen === true) {
            this.trapFocusService.stop();
        }
        this.disposable?.dispose();
    }
    public dispose() {
        this.logger.trace('dispose');
        this.disposable?.dispose();
    }

    private onClickToggle = (event: MouseEvent) => {
        this.logger.trace('onClickToggle', event);
        event.preventDefault();
        if (this.isOpen === true) {
            this.close();
        } else {
            this.open();
        }
    }

    private onStopTrapFocus = () => {
        this.logger.trace('onStopTrapFocus');
        this.isOpen = false;
        this.toggleButton?.setAttribute('aria-expanded', 'false');
        this.transitionService.run(this.panel!, (element) => {
            this.ea.publish(Channels.ProfileStatus, <IProfileStatus>{status: ProfileStatus.Closing, id: this.id});
            this.p.requestAnimationFrame(() => {
                setState(element, 'profile', 'hide');
            });
        }, (element) => {
            element.hidden = true;
            this.ea.publish(Channels.ProfileStatus, <IProfileStatus>{status: ProfileStatus.Closed, id: this.id});
        });
        return Promise.resolve();
    }

    private open() {
        this.logger.trace('open');
        this.isOpen = true;
        this.toggleButton?.setAttribute('aria-expanded', 'true');

        const firstItem = this.panel?.querySelector('a, button') as HTMLElement;

        return this.trapFocusService.start(
            this.toggleButton as HTMLButtonElement,
            this.panel as HTMLElement,
            this.element,
            undefined,
            this.onStopTrapFocus,
            firstItem
        ).then(() => {
            this.panel!.hidden = false;
            this.transitionService.run(this.panel!, (element) => {
                this.ea.publish(Channels.ProfileStatus, <IProfileStatus>{status: ProfileStatus.Opening, id: this.id});
                this.p.requestAnimationFrame(() => {
                    setState(element, 'profile', 'show');
                });
            }, () => {
                this.ea.publish(Channels.ProfileStatus, <IProfileStatus>{status: ProfileStatus.Opened, id: this.id});
            });
        });
    }

    private close() {
        this.logger.trace('close');
        return this.trapFocusService.stop();
    }

    private onProfileEvent = (data: IProfile): Promise<unknown> => {
        this.logger.trace('onProfileEvent', data);
        let handled: Promise<unknown> = Promise.resolve();
        if (isTargeted(data.id, this.id) === true) {
            if (data.action === ProfileAction.Open && this.isOpen === false) {
                handled = this.open();
            } else if (data.action === ProfileAction.Close && this.isOpen === true) {
                handled = this.close();
            } else if (data.action === ProfileAction.Toggle) {
                handled = this.isOpen === true ? this.close() : this.open();
            }
        }
        return handled;
    }

}
