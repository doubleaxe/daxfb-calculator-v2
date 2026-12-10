import type { InterfaceOf } from '@daxfb/shared/types/UtilityTypes.js';
import { createInjectionState } from '@vueuse/core';
import { reactive } from 'vue';

export class ToolbarBarStoreImpl {
    showAboutDialog = false;
}

export type ToolbarBarStore = InterfaceOf<ToolbarBarStoreImpl>;

const [useProvideToolbarBarStore, _useToolbarBarStore] = createInjectionState(
    (toolbarBarStore: ToolbarBarStore): ToolbarBarStore => reactive(toolbarBarStore)
);

export { useProvideToolbarBarStore };
export function useToolbarBarStore() {
    const toolbarBarStore = _useToolbarBarStore();
    if (!toolbarBarStore) {
        throw new Error('ToolbarBarStore is not provided');
    }
    return toolbarBarStore;
}
