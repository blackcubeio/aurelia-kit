import {customAttribute, ILogger, INode, resolve} from "aurelia";
import {setState} from '../utils/state-classes';

/**
 * Password field rendered by the PHP Input widget: [data-password=toggle] switches the input between password and
 * text, and sets the data-password-show / data-password-hide classes of [data-password=icon-hidden] and
 * [data-password=icon-visible].
 */
@customAttribute('bleet-password')
export class BleetPasswordCustomAttribute
{
    private button?: HTMLElement;
    private iconHidden?: HTMLElement;
    private iconVisible?: HTMLElement;
    private input?: HTMLInputElement;

    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('bleet-password'),
        private readonly element: HTMLElement = resolve(INode) as HTMLElement,
    ) {
    }

    public attaching(): void
    {
        this.button = this.element.querySelector('[data-password=toggle]') ?? undefined;
        this.iconHidden = this.button?.querySelector('[data-password=icon-hidden]') ?? undefined;
        this.iconVisible = this.button?.querySelector('[data-password=icon-visible]') ?? undefined;
        this.input = this.element.querySelector('input') ?? undefined;
    }

    public attached(): void
    {
        this.button?.addEventListener('click', this.onToggle);
    }

    public detaching(): void
    {
        this.button?.removeEventListener('click', this.onToggle);
    }

    private onToggle = (event: MouseEvent): void => {
        event.preventDefault();

        const isPassword = this.input?.type === 'password';

        if (this.input !== undefined && this.input !== null) {
            this.input.type = isPassword === true ? 'text' : 'password';
        }

        if (this.iconHidden !== undefined && this.iconHidden !== null) {
            setState(this.iconHidden, 'password', isPassword === true ? 'hide' : 'show');
        }
        if (this.iconVisible !== undefined && this.iconVisible !== null) {
            setState(this.iconVisible, 'password', isPassword === true ? 'show' : 'hide');
        }
    }
}