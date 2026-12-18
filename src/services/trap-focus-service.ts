import {DI, ILogger, IPlatform, resolve} from "aurelia";

export interface ITrapFocusService extends TrapFocusService { }
export const ITrapFocusService = /*@__PURE__*/DI.createInterface<ITrapFocusService>('ITrapFocusService', (x) => x.transient(TrapFocusService));

/**
 * Keeps the focus inside a panel (dropdown, select, profile menu): Tab / Shift+Tab loop, arrows move, Escape and a
 * click outside stop it. Elements hidden inside the panel are not focusable. The focusable elements are read again at
 * each key — the panel may have changed since start(): rows filtered, rows rendered again — and a key moves from the
 * element that has the focus, a click on a row included; without one, it moves from an end of the panel.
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

        if (initialFocusElement !== undefined && initialFocusElement !== null && this.focusableElements.includes(initialFocusElement) === true) {
            this.lastFocusedElement = initialFocusElement;
        } else {
            this.lastFocusedElement = this.focusableElements.length > 0 ? this.focusableElements[0] : null;
        }

        this.logger.trace('start: add keydown listener');
        this.p.requestAnimationFrame(() => {
            this.logger.trace('start: focus initial element', this.lastFocusedElement);
            this.lastFocusedElement?.focus();

        });
        this.target.addEventListener('keydown', this.onKeyDown);
        this.p.document.addEventListener('click', this.onClickOutside);
        this.started = true;
        let started: Promise<unknown> = Promise.resolve();
        if (this.startCallback !== null) {
            const startResult = this.startCallback();
            if (startResult instanceof Promise) {
                started = startResult;
            }
        }
        return started;

    }
    /**
     * Stops the trap: the stop callback may return a value or a Promise; the opener gets the focus back and the
     * state is cleaned in every case, a rejected callback rejects the returned Promise.
     */
    public stop() {
        this.logger.trace('stop');
        return new Promise((resolve, reject) => {
            if (this.started === true) {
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
        if (this.started === true) {
            this.opener = null;
            this.startCallback = null;
            this.stopCallback = null;
            this.target = null;
            this.lastFocusedElement = null;
            this.focusableElements = [];
            this.started = false;
        }
    }

    /**
     * The focusable elements as the panel is now, and the current one: the element that has the focus when it is one
     * of them, else the last one focused by the trap — -1 when it is no longer there.
     */
    private focusedElementIndex() : number {
        this.buildFocusableElements();
        const active = this.p.document.activeElement as HTMLElement | null;
        if (active !== null && this.focusableElements.includes(active) === true) {
            this.lastFocusedElement = active;
        }
        return this.lastFocusedElement === null ? -1 : this.focusableElements.indexOf(this.lastFocusedElement);
    }

    /**
     * The previous element; from the first, the last when it loops; without a current one, the last.
     */
    private focusPreviousElement(loop = true): HTMLElement | null {
        const currentIndex = this.focusedElementIndex();
        const lastIndex = this.focusableElements.length - 1;
        let nextIndex = -1;
        if (currentIndex === -1 || (currentIndex === 0 && loop === true)) {
            nextIndex = lastIndex;
        } else if (currentIndex > 0) {
            nextIndex = currentIndex - 1;
        }
        return this.focusAt(nextIndex);
    }

    /**
     * The next element; from the last, the first when it loops; without a current one, the first.
     */
    private focusNextElement(loop = true): HTMLElement | null {
        const currentIndex = this.focusedElementIndex();
        const lastIndex = this.focusableElements.length - 1;
        let nextIndex = -1;
        if (currentIndex === -1 || (currentIndex === lastIndex && loop === true)) {
            nextIndex = 0;
        } else if (currentIndex < lastIndex) {
            nextIndex = currentIndex + 1;
        }
        return this.focusAt(nextIndex);
    }

    /**
     * The element at this index takes the focus, on the next frame; an index out of the list keeps the current one.
     */
    private focusAt(index: number): HTMLElement | null {
        if (index >= 0 && index < this.focusableElements.length) {
            this.lastFocusedElement = this.focusableElements[index];
            this.p.requestAnimationFrame(() => {
                this.logger.trace('focusAt: focusing', this.lastFocusedElement);
                this.lastFocusedElement?.focus();
            });
        }
        return this.lastFocusedElement;
    }

    private onKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Tab') {
            event.preventDefault();
            if (event.shiftKey === true) {
                this.focusPreviousElement(true);
            } else {
                this.focusNextElement(true);
            }
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            this.focusPreviousElement(false);
        } else if (event.key === 'ArrowDown') {
            event.preventDefault();
            this.focusNextElement(false);
        } else if (event.key === 'Escape') {
            event.preventDefault();
            this.stop();
        }
    };
    private onClickOutside = (event: MouseEvent) => {
        this.logger.trace('onClickOutside', event);
        if (this.started === true && this.globalElement !== null && event.target !== null) {
            this.logger.trace('onClickOutside: checking if click is outside globalElement', event.target, this.globalElement);
            if (this.globalElement.contains(event.target as Node) === false) {
                this.stop();
            }
        }
    }
}
