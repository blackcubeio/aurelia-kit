import { IContainer, IRegistry } from 'aurelia';
import { ApiConfiguration, type ConfigInterface } from '@blackcube/aurelia-api';
import { IStorageService } from './services/storage-service';
import { ITransitionService } from './services/transition-service';
import { ITrapFocusService } from './services/trap-focus-service';
import { setState, type StateName } from './utils/state-classes';

import {
    BleetAlertCustomAttribute,
    BleetBadgeCustomAttribute,
    BleetBurgerCustomAttribute,
    BleetDropdownCustomAttribute,
    BleetMenuCustomAttribute,
    BleetModalTriggerCustomAttribute,
    BleetPagerCustomAttribute,
    BleetPasswordCustomAttribute,
    BleetProfileCustomAttribute,
    BleetTabsCustomAttribute,
    BleetToasterTriggerCustomAttribute,
    BleetAjaxifyTriggerCustomAttribute,
    BleetPopoverCustomAttribute,
    BleetPopoverTriggerCustomAttribute,
    BleetToasterCustomAttribute,
    BleetToastCustomAttribute,
    BleetOverlayCustomAttribute,
    BleetFocusCustomAttribute,
    BleetFirstErrorCustomAttribute
} from './attributes';

import {
    BleetAjaxify,
    BleetDialog
} from './components';
import { AbstractDialog, AbstractDropdown, AbstractPager, AbstractToaster, PagerEvent } from './abstracts/components';
import type { IDropdownGroup, IDropdownOption, IDropdownRow, IPagerDetail } from './abstracts/components';

import {
    Channels,
    OverlayAction,
    OverlayStatus,
    ProfileAction,
    ProfileStatus,
    ModalAction,
    ModalStatus,
    ToasterAction,
    ToasterStatus,
    MenuAction,
    MenuStatus,
    BadgeAction,
    UiLevel,
    UiToastIcon,
    UiIcon,
    DialogAction,
    AjaxifyAction,
    AjaxifyTriggerMode,
    PopoverAction,
    PopoverStatus,
    UploadAction,
    FormAction
} from './enums/event-aggregator';

import type { IDialogResponse } from './interfaces/dialog';

import type {
    IOverlay,
    IOverlayStatus,
    IModal,
    IModalStatus,
    IToaster,
    IToasterStatus,
    IToast,
    IMenu,
    IMenuStatus,
    IBadge,
    IProfile,
    IProfileStatus,
    IAjaxify,
    IPopover,
    IPopoverStatus,
    IUpload,
    IForm
} from './interfaces/event-aggregator';

export {
    BleetAlertCustomAttribute,
    BleetBadgeCustomAttribute,
    BleetBurgerCustomAttribute,
    BleetDropdownCustomAttribute,
    BleetMenuCustomAttribute,
    BleetModalTriggerCustomAttribute,
    BleetPagerCustomAttribute,
    BleetPasswordCustomAttribute,
    BleetProfileCustomAttribute,
    BleetTabsCustomAttribute,
    BleetToasterTriggerCustomAttribute,
    BleetAjaxifyTriggerCustomAttribute,
    BleetPopoverCustomAttribute,
    BleetPopoverTriggerCustomAttribute,
    BleetToasterCustomAttribute,
    BleetToastCustomAttribute,
    BleetOverlayCustomAttribute,
    BleetFocusCustomAttribute,
    BleetFirstErrorCustomAttribute,
    BleetAjaxify,
    BleetDialog,
    AbstractDialog,
    AbstractDropdown,
    AbstractPager,
    AbstractToaster,
    PagerEvent,
    Channels,
    OverlayAction,
    OverlayStatus,
    ProfileAction,
    ProfileStatus,
    ModalAction,
    ModalStatus,
    ToasterAction,
    AjaxifyAction,
    AjaxifyTriggerMode,
    PopoverAction,
    PopoverStatus,
    UploadAction,
    FormAction,
    ToasterStatus,
    MenuAction,
    MenuStatus,
    BadgeAction,
    UiLevel,
    UiToastIcon,
    UiIcon,
    DialogAction,
    IStorageService,
    ITransitionService,
    ITrapFocusService,
    setState
};

/** The interfaces and the types: named apart, as a bundler transpiling file by file cannot tell them from the values. */
export type {
    IOverlay,
    IOverlayStatus,
    IModal,
    IModalStatus,
    IToaster,
    IToasterStatus,
    IToast,
    IMenu,
    IMenuStatus,
    IBadge,
    IProfile,
    IProfileStatus,
    IDialogResponse,
    IAjaxify,
    IPopover,
    IPopoverStatus,
    IUpload,
    IForm,
    IDropdownGroup,
    IDropdownOption,
    IDropdownRow,
    IPagerDetail,
    StateName
};
const DefaultComponents: IRegistry[] = [
    BleetAlertCustomAttribute as unknown as IRegistry,
    BleetBurgerCustomAttribute as unknown as IRegistry,
    BleetDropdownCustomAttribute as unknown as IRegistry,
    BleetMenuCustomAttribute as unknown as IRegistry,
    BleetModalTriggerCustomAttribute as unknown as IRegistry,
    BleetPagerCustomAttribute as unknown as IRegistry,
    BleetProfileCustomAttribute as unknown as IRegistry,
    BleetPasswordCustomAttribute as unknown as IRegistry,
    BleetBadgeCustomAttribute as unknown as IRegistry,
    BleetTabsCustomAttribute as unknown as IRegistry,
    BleetToasterTriggerCustomAttribute as unknown as IRegistry,
    BleetAjaxifyTriggerCustomAttribute as unknown as IRegistry,
    BleetPopoverCustomAttribute as unknown as IRegistry,
    BleetPopoverTriggerCustomAttribute as unknown as IRegistry,
    BleetToasterCustomAttribute as unknown as IRegistry,
    BleetToastCustomAttribute as unknown as IRegistry,
    BleetOverlayCustomAttribute as unknown as IRegistry,
    BleetFocusCustomAttribute as unknown as IRegistry,
    BleetFirstErrorCustomAttribute as unknown as IRegistry,
    BleetAjaxify as unknown as IRegistry,
    BleetDialog as unknown as IRegistry
];

function createBleetConfiguration(optionsCallback?: (options: ConfigInterface) => void) {
    return {
        register(container: IContainer) {
            const apiConfiguration = optionsCallback !== undefined && optionsCallback !== null ? ApiConfiguration.customize(optionsCallback) : ApiConfiguration;
            apiConfiguration.register(container);

            return container.register(...DefaultComponents);
        },
        customize(callback: (options: ConfigInterface) => void) {
            return createBleetConfiguration(callback);
        }
    };
}

export const BleetConfiguration = createBleetConfiguration();
