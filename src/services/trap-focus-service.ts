import {DI, ILogger, IPlatform, resolve} from "aurelia";

export interface ITrapFocusService extends TrapFocusService { }
export const ITrapFocusService = /*@__PURE__*/DI.createInterface<ITrapFocusService>('ITrapFocusService', (x) => x.transient(TrapFocusService));

/**
 * Keeps the focus inside a panel (dropdown, select, profile menu): Tab / Shift+Tab loop, arrows move, Escape and a
 * click outside stop it. Elements hidden inside the panel are not focusable.
 */
export class TrapFocusService
{

    public focusableElementsQuerySelector = '[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"]), [accesskey], summary, canvas, audio, video, details, iframe, [contenteditable]';

    private opener: HTMLElement|null = null;
    private target: HTMLElement|null = null;
    private globalElement: HTMLElement|null = null;
    private startCallback: Function|null = null;
    private stopCallback: Function|null = null;
    private focusableElements: HTMLElement[] = [];
    private lastFocusedElement: HTMLElement|null = null;
    private started: boolean = false;


    public constructor(
        private readonly logger: ILogger = resolve(ILogger).scopeTo('TrapFocusService'),
        private readonly p: IPlatform = resolve(IPlatform),
    ) {
        this.logger.trace('constructor')
    }

    private buildFocusableElements() {
        this.focusableElements = [];
        const focusableElements = this.target?.querySelectorAll(this.focusableElementsQuerySelector);
        focusableElements?.forEach((element: Element) => {
            const isDisabled = element.hasAttribute('disabled');
            const isAriaHidden = (element.getAttribute('aria-hidden') === 'true');
            const isNotTabbable = (element.getAttribute('tabindex') === '-1');
            if (isDisabled === false && isAriaHidden === false && isNotTabbable === false && this.isHiddenInTarget(element) === false) {
                this.focusableElements.push(element as HTMLElement);
            }
        });
    }

    /**
     * Element hidden (hidden attribute or display: none) by itself or by an ancestor inside the target; the target's
     * own state is not looked at, it is shown right after start().
     */
    private isHiddenInTarget(element: Element): boolean {
        let hidden = false;
        let current: Element | null = element;
        while (hidden === false && current !== null && current !== this.target) {
            hidden = (current as HTMLElement).hidden === true || this.p.window.getComputedStyle(current).display === 'none';
            current = current.parentElement;
        }
        return hidden;
    }

    public start(opener: HTMLElement, target: HTMLElement, globalElement: HTMLElement, startCallback?: Function, stopCallback?: Function, initialFocusElement?: HTMLElement) {
        this.logger.trace('start', opener, target);
        this.startCallback = startCallback ?? null;
        this.stopCallback = stopCallback ?? null;
        this.opener = opener;
        this.target = target;
        this.globalElement = globalElement;
        this.buildFocusableElements();

        if (initialFocusElement && this.focusableElements.includes(initialFocusElement)) {
            this.lastFocusedElement = initialFocusElement;
        } else {
            this.lastFocusedElement = this.focusableElements[0] || undefined;
        }

        this.logger.trace('start: add keydown listener');
        this.p.requestAnimationFrame(() => {
            this.logger.trace('start: focus initial element', this.lastFocusedElement);
            this.lastFocusedElement?.focus();

        });
        this.target.addEventListener('keydown', this.onKeyDown);
        this.p.document.addEventListener('click', this.onClickOutside);
        this.started = true;
        if(this.startCallback) {
            const promise = this.startCallback();
            if (promise && promise instanceof Promise) {
                return promise;
            }
        }
        return Promise.resolve();

    }
    /**
     * Stops the trap: the stop callback may return a value or a Promise; the opener gets the focus back and the
     * state is cleaned in every case, a rejected callback rejects the returned Promise.
     */
    public stop() {
        this.logger.trace('stop');
        return new Promise((resolve, reject) => {
            if (this.started) {
                this.logger.trace('stop: remove keydown listener');
                this.target?.removeEventListener('keydown', this.onKeyDown);
                this.p.document.removeEventListener('click', this.onClickOutside);
                const stopped = Promise.resolve(this.stopCallback !== null ? this.stopCallback() : undefined);
                this.p.requestAnimationFrame(() => {
                    this.opener?.focus();
                    this.cleanup();
                    stopped.then(resolve, reject);
                });
            } else {
                reject('TrapFocusService: not started');
            }
        });
    }
    private cleanup() {
        this.logger.trace('cleanup');
        if (this.started) {
            this.opener = null;
            this.startCallback = null;
            this.stopCallback = null;
            this.target = null;
            this.lastFocusedElement = null;
            this.focusableElements = [];
            this.started = false;
        }
    }


    private focusedElementIndex() : number {
        let index = -1;
        if (this.lastFocusedElement) {
            index = this.focusableElements.indexOf(this.lastFocusedElement);
        }
        if (index === -1 && this.lastFocusedElement !== undefined) {
            this.lastFocusedElement = null;
        }
        return index;
    }
    private focusPreviousElement(loop = true): HTMLElement | null {

        const currentIndex = this.focusedElementIndex();
        if (currentIndex === -1) {
            return null;
        }
        let changed = false;
        if (currentIndex === 0 && loop === true) {
            this.lastFocusedElement = this.focusableElements[this.focusableElements.length - 1];
            changed = true;
        } else if (currentIndex > 0) {
            this.lastFocusedElement = this.focusableElements[currentIndex - 1];
            changed = true;
        }
        if (changed === true) {
            this.p.requestAnimationFrame(() => {
                this.logger.trace('focusPreviousElement: focusing', this.lastFocusedElement);
                this.lastFocusedElement?.focus();
            });
        }
        return this.lastFocusedElement;
    }
    private focusNextElement(loop = true): HTMLElement | null {
        const currentIndex = this.focusedElementIndex();
        if (currentIndex === -1) {
            return null;
        }
        let changed = false;
        if (currentIndex === this.focusableElements.length - 1 && loop === true) {
            this.lastFocusedElement = this.focusableElements[0];
            changed = true;
        } else if (currentIndex < this.focusableElements.length - 1) {
            this.lastFocusedElement = this.focusableElements[currentIndex + 1];
            changed = true;
        }
        if (changed === true) {
            this.p.requestAnimationFrame(() => {
                this.logger.trace('focusNextElement: focusing', this.lastFocusedElement);
                this.lastFocusedElement?.focus();
            });
        }
        return this.lastFocusedElement;
    }

    private onKeyDown = (event: KeyboardEvent) => {
        let changeFocus = false;
        if (event.key === 'Tab') {
            if (event.shiftKey) {
                event.preventDefault();
                this.lastFocusedElement = this.focusPreviousElement(true);
            } else {
                event.preventDefault();
                this.lastFocusedElement = this.focusNextElement(true);
            }
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            this.lastFocusedElement = this.focusPreviousElement(false);
        } else if (event.key === 'ArrowDown') {
            event.preventDefault();
            this.lastFocusedElement = this.focusNextElement(false);
        } else if (event.key === 'Escape') {
            event.preventDefault();
            this.stop();
        }
    };
    private onClickOutside = (event: MouseEvent) => {
        this.logger.trace('onClickOutside', event);
        if (this.started && this.globalElement && event.target) {
            this.logger.trace('onClickOutside: checking if click is outside globalElement', event.target, this.globalElement);
            if (!this.globalElement.contains(event.target as Node)) {
                this.stop();
            }
        }
    }
}