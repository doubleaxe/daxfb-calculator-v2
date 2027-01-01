import type { InterfaceOf } from '@daxfb/shared/types/UtilityTypes.js';
import { createInjectionState } from '@vueuse/core';
import { reactive } from 'vue';

type StatusBarRender = () => string;

export class StatusBarStoreImpl {
    hoveredItem: StatusBarRender | undefined;
    selectedItem: StatusBarRender | undefined;

    setHoveredItem(item: StatusBarRender | undefined) {
        this.hoveredItem = item;
    }
    setSelectedItem(item: StatusBarRender | undefined) {
        this.selectedItem = item;
    }
}

export type StatusBarStore = InterfaceOf<StatusBarStoreImpl>;

const [useProvideStatusBarStore, _useStatusBarStore] = createInjectionState(
    (statusBarStore: StatusBarStore): StatusBarStore => reactive(statusBarStore)
);

export { useProvideStatusBarStore };
export function useStatusBarStore() {
    const statusBarStore = _useStatusBarStore();
    if (!statusBarStore) {
        throw new Error('StatusBarStore is not provided');
    }
    return statusBarStore;
}
