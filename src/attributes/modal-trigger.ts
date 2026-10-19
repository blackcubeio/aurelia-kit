import {bindable, customAttribute, IEventAggregator, ILogger, INode, resolve} from "aurelia";
import {Channels, ModalAction} from '../enums/event-aggregator';
import {IModal} from '../interfaces/event-aggregator';

/**
 * Click on the element: publishes ModalAction.Toggle on Channels.Modal with the id and url of the dialog to open
 * (rendered by Bleet::modal($id)->trigger($url) / Bleet::drawer($id)->trigger($url)).
 */
@customAttribute({ name: 'bleet-modal-trigger', defaultProperty: 'id' })
export class BleetModalTriggerCustomAttribute {

    @bindable id: string = '';
    @bindable() url: string = '';
    @bindable() color: string = 'primary';

    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('bleet-modal-trigger'),
        private readonly element: HTMLElement = resolve(INode) as HTMLElement,
        private readonly ea: IEventAggregator = resolve(IEventAggregator),
    ) {
        this.logger.trace('constructor')
    }

    public attaching()
    {
        this.logger.trace('attaching');
    }

    public attached()
    {
        this.logger.trace('attached');
        this.element.addEventListener('click', this.onClick);
    }

    public detaching()
    {
        this.logger.trace('detaching');
        this.element.removeEventListener('click', this.onClick);
    }
    public dispose()
    {
        this.logger.trace('dispose');
    }

    private onClick = (event: Event): void => {
        this.logger.trace('onClick', event);
        event.preventDefault();

        this.ea.publish(Channels.Modal, <IModal>{
            action: ModalAction.Toggle,
            id: this.id,
            url: this.url,
            color: this.color,
        });
    };

}
