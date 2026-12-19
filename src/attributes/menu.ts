import {bindable, customAttribute, IDisposable, IEventAggregator, ILogger, INode, IPlatform, resolve} from "aurelia";
import {Channels, MenuAction, MenuStatus, OverlayAction, OverlayStatus} from '../enums/event-aggregator';
import {IMenu, IMenuStatus, IOverlay, IOverlayStatus} from '../interfaces/event-aggregator';
import {ITransitionService} from '../services/transition-service';
import {IStorageService} from '../services/storage-service';
import {ITrapFocusService} from '../services/trap-focus-service';
import {setState} from '../utils/state-classes';
import {isTargeted} from '../utils/targeting';

/**
 * Side menu rendered by the PHP Sidebar widget: opened and closed through Channels.Menu with
 * the data-menu-show / data-menu-hide classes of the element; [data-menu=toggle-button-ID]
 * shows or hides [data-menu=toggle-list-ID] (hidden attribute, accordion: opening one closes the others) and sets
 * the data-menu-show / data-menu-hide classes of its svg[data-menu=icon]. The open sublists are kept in storage; a
 * button added after attaching is linked on its first click.
 * Open, the focus is trapped in the menu (ITrapFocusService), on [data-menu=close] first, and the page (body) takes the
 * data-menu-page-show classes of the element (data-menu-page-hide once closed). The close button, the overlay, Escape
 * and a click on a link of the menu close it; the focus goes back to what opened it.
 */
@customAttribute({name: 'blak-menu', defaultProperty: 'id'})
export class BlakMenuCustomAttribute
{
    @bindable id: string = '';
    private disposable?: IDisposable;
    private disposableOverlay?: IDisposable;
    private closeButton?: HTMLButtonElement;
    private toggleButtons?: NodeListOf<HTMLButtonElement>;
    private sublists: Map<HTMLButtonElement, {list: HTMLElement, svg: HTMLElement}> = new Map();
    private isOpen: boolean = false;
    private closingFromOverlay: boolean = false;
    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('blak-menu'),
        private readonly ea:IEventAggregator = resolve(IEventAggregator),
        private readonly element: HTMLElement = resolve(INode) as HTMLElement,
        private readonly p: IPlatform = resolve(IPlatform),
        private readonly transitionService: ITransitionService = resolve(ITransitionService),
        private readonly storageService: IStorageService = resolve(IStorageService),
        private readonly trapFocusService: ITrapFocusService = resolve(ITrapFocusService),
    ) {
        this.logger.trace('constructor')
    }

    public attaching()
    {
        this.logger.trace('attaching');
        this.closeButton = this.element.querySelector('[data-menu=close]') as HTMLButtonElement;
        this.toggleButtons = this.element.querySelectorAll('[data-menu^="toggle-button"]');
        this.initMenuButtons();
    }
    public attached()
    {
        this.logger.trace('attached');
        this.disposable = this.ea.subscribe(Channels.Menu, this.onMenuEvent);
        this.disposableOverlay = this.ea.subscribe(Channels.OverlayStatus, this.onOverlayStatus);
        this.closeButton?.addEventListener('click', this.onClickClose);
        this.element.addEventListener('click', this.onClickToggleButtons)
        this.element.addEventListener('click', this.onClickLink);
    }

    public detaching()
    {
        this.logger.trace('detaching');
        this.closeButton?.removeEventListener('click', this.onClickClose);
        this.element.removeEventListener('click', this.onClickToggleButtons)
        this.element.removeEventListener('click', this.onClickLink);
        if (this.isOpen === true) {
            this.trapFocusService.stop().catch((error: unknown) => {
                this.logger.trace('detaching: no trap to stop', error);
            });
        }
        this.disposableOverlay?.dispose();
        this.disposable?.dispose();
    }
    public dispose() {
        this.logger.trace('dispose');
        this.disposableOverlay?.dispose();
        this.disposable?.dispose();
    }

    /**
     * The focus is trapped from what has it (the burger): it goes back there once the menu is closed. The trap starts
     * once the show classes are set — the menu must be visible to take the focus. Its "outside" is the page: the
     * click that opens the menu — outside the menu — would close it at once; the overlay, which covers the outside,
     * closes it on a click.
     */
    private open(fromOverlay: boolean = false) {
        if (this.isOpen === false) {
            this.logger.trace('open');
            this.isOpen = true;
            const opener = this.p.document.activeElement as HTMLElement;
            this.transitionService.run(this.element, (element: HTMLElement) => {
                if (fromOverlay === false) {
                    this.ea.publish(Channels.Overlay, <IOverlay>{action: OverlayAction.Open});
                }
                this.ea.publish(Channels.MenuStatus, <IMenuStatus>{status: MenuStatus.Opening, id: this.id});
                setState(element, 'menu', 'show');
                setState(this.p.document.body, 'menu-page', 'show', element);
                element.ariaHidden = 'false';
                if (this.isOpen === true) {
                    this.trapFocusService.start(opener, element, this.p.document.body, undefined, this.onStopTrapFocus, this.closeButton);
                }
            }, (element: HTMLElement) => {
                this.ea.publish(Channels.MenuStatus, <IMenuStatus>{status: MenuStatus.Opened, id: this.id});
            });
        }
    }

    /**
     * Every close stops the focus trap, which hides the menu (onStopTrapFocus): Escape stops it too. Closed in the
     * frame it opens, the trap is not started yet: the menu is hidden at once.
     */
    private close(fromOverlay: boolean = false) {
        if (this.isOpen === true) {
            this.logger.trace('close');
            this.closingFromOverlay = fromOverlay;
            this.trapFocusService.stop().catch((error: unknown) => {
                this.logger.trace('close: no trap started', error);
                this.hide();
            });
        }
    }

    private hide() {
        this.logger.trace('hide');
        const fromOverlay = this.closingFromOverlay;
        this.isOpen = false;
        this.closingFromOverlay = false;
        this.transitionService.run(this.element, (element: HTMLElement) => {
            this.ea.publish(Channels.MenuStatus, <IMenuStatus>{status: MenuStatus.Closing, id: this.id});
            if (fromOverlay === false) {
                this.ea.publish(Channels.Overlay, <IOverlay>{action: OverlayAction.Close});
            }
            setState(element, 'menu', 'hide');
            setState(this.p.document.body, 'menu-page', 'hide', element);
            element.ariaHidden = 'true';
        }, (element: HTMLElement) => {
            this.ea.publish(Channels.MenuStatus, <IMenuStatus>{status: MenuStatus.Closed, id: this.id});
        });
    }

    private onStopTrapFocus = () => {
        this.logger.trace('onStopTrapFocus');
        this.hide();
        return Promise.resolve();
    }

    private onClickClose = (event: MouseEvent) => {
        this.logger.trace('onClickClose', event);
        event.preventDefault();
        this.close();
    }

    /**
     * A link followed from the open menu closes it; the link is followed.
     */
    private onClickLink = (event: MouseEvent) => {
        const link = (event.target as HTMLElement).closest('a');
        if (link !== null && this.isOpen === true) {
            this.logger.trace('onClickLink', link);
            this.close();
        }
    }

    private onClickToggleButtons = (event: MouseEvent) => {
        const target = event.target as HTMLElement;
        const btn = target.closest('[data-menu^="toggle-button"]') as HTMLButtonElement | null;
        if (btn !== null && btn.matches('[data-menu^="toggle-button"]') === true) {
            event.preventDefault();
            this.toggleButton(btn);
        }
    }

    private initMenuButtons() {
        this.logger.trace('initMenu');
        this.toggleButtons?.forEach((btn: HTMLButtonElement) => {
            this.initButton(btn);
        });
    }

    /**
     * Links a toggle button to its list and restores the stored state; called at attaching for the buttons present,
     * and on the first click for a button added to the menu afterwards.
     */
    private initButton(btn: HTMLButtonElement) {
        if (this.sublists.has(btn) === false) {
            const id = btn.dataset.menu?.replace('toggle-button-', '');
            const list = this.element.querySelector(`[data-menu="toggle-list-${id}"]`) as HTMLElement | null;
            const svg = btn.querySelector('svg[data-menu=icon]') as HTMLElement | null;
            if (list !== null && svg !== null) {
                this.sublists.set(btn, {list, svg});
                this.setSublist(btn, this.storageService.load(`toggle-list-${id}`, false) === true);
            }
        }
    }

    /**
     * Accordion: opening a list closes the other ones.
     */
    private toggleButton(btn: HTMLButtonElement) {
        this.initButton(btn);
        const sublist = this.sublists.get(btn);
        if (sublist !== undefined) {
            const open = sublist.list.hidden === true;
            if (open === true) {
                this.closeOtherButtons(btn);
            }
            this.setSublist(btn, open);
        }
    }

    private closeOtherButtons(except: HTMLButtonElement) {
        this.sublists.forEach((value, key) => {
            if (key !== except) {
                this.setSublist(key, false);
            }
        });
    }

    private setSublist(btn: HTMLButtonElement, open: boolean) {
        const sublist = this.sublists.get(btn);
        if (sublist !== undefined) {
            const id = btn.dataset.menu?.replace('toggle-button-', '');
            sublist.list.hidden = open === false;
            setState(sublist.svg, 'menu', open === true ? 'show' : 'hide');
            btn.ariaExpanded = open === true ? 'true' : 'false';
            this.storageService.save(`toggle-list-${id}`, open);
        }
    }
    private onMenuEvent = (data: IMenu) => {
        this.logger.trace('onMenuEvent', data);
        if (isTargeted(data.id, this.id) === false) {
            this.logger.trace('onMenuEvent for another menu', data);
        } else if (data.action === MenuAction.Close) {
            this.logger.trace('Menu Close action received');
            this.close();
        } else if (data.action === MenuAction.Open) {
            this.logger.trace('Menu Open action received');
            this.open();
        } else if (data.action === MenuAction.Toggle) {
            this.logger.trace('Menu Toggle action received');
            if (this.isOpen === true) {
                this.close();
            } else {
                this.open();
            }
        }
    }
    private onOverlayStatus = (data: IOverlayStatus) => {
        if (data.status === OverlayStatus.Closing) {
            this.logger.trace('Overlay Close action received');
            this.close(true);
        } else {
            this.logger.trace('onOverlayStatus unhandled', data);
        }
    }
}