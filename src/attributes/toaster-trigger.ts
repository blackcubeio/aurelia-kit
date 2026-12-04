import {bindable, customAttribute, IEventAggregator, ILogger, INode, resolve} from "aurelia";
import {Channels, ToasterAction, UiLevel, UiToastIcon} from '../enums/event-aggregator';
import {IToaster} from '../interfaces/event-aggregator';

/**
 * Click on the element: publishes one toast (id, level, icon, title, content, duration, reload) on Channels.Toaster.
 */
@customAttribute({ name: 'bleet-toaster-trigger', defaultProperty: 'id' })
export class BleetToasterTriggerCustomAttribute {

    @bindable id: string = '';
    @bindable() public level: UiLevel = UiLevel.Info;
    @bindable() public icon: UiToastIcon = UiToastIcon.Info;
    @bindable() public title: string = '';
    @bindable() public content: string = '';
    @bindable() public duration: number = 0; // Duration in milliseconds
    @bindable() public reload: boolean | number = false; // true: when the toast closes; a number: after that many milliseconds
    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('bleet-toaster-trigger'),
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

    private onClick = (event: Event) => {
        this.logger.trace('onClick', event);
        event.preventDefault();
        this.ea.publish(Channels.Toaster, <IToaster>{
            action: ToasterAction.Add, toast:
                {
                    id: this.id,
                    duration: this.duration,
                    reload: this.reload,
                    level: this.level,
                    icon: this.icon,
                    title: this.title,
                    content: this.content
                }
        });
    }
}
