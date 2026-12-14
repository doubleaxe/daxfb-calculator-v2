import { useEventListener } from '@vueuse/core';
import { watch } from 'vue';

import type { FactoryPaletteState } from '#core/stores/FactoryPaletteState.js';
import type { SummaryPanelState, SummaryPanelWidthType } from '#core/stores/SummaryPanelState.js';

const uiStateStorageKey = 'daxfb-ui-state';

type UiState = {
    factoryPaletteOpened: boolean;
    width: SummaryPanelWidthType;
};

function parseUiState(serialized: null | string): Partial<UiState> | undefined {
    if (!serialized) {
        return undefined;
    }
    try {
        const parsed: unknown = JSON.parse(serialized);
        if (typeof parsed !== 'object' || parsed === null) {
            return undefined;
        }
        const uiState = parsed as Partial<UiState>;
        return {
            ...(typeof uiState.factoryPaletteOpened === 'boolean'
                ? { factoryPaletteOpened: uiState.factoryPaletteOpened }
                : {}),
            ...(uiState.width === 0 || uiState.width === 1 || uiState.width === 2 ? { width: uiState.width } : {}),
        };
    } catch {
        return undefined;
    }
}

function readUiState(): Partial<UiState> | undefined {
    try {
        return parseUiState(localStorage.getItem(uiStateStorageKey));
    } catch {
        return undefined;
    }
}

export function useUiStateStorage(factoryPaletteState: FactoryPaletteState, summaryPanelState: SummaryPanelState) {
    function applyUiState(uiState: Partial<UiState> | undefined) {
        if (
            uiState?.factoryPaletteOpened !== undefined &&
            uiState.factoryPaletteOpened !== factoryPaletteState.factoryPaletteOpened
        ) {
            factoryPaletteState.factoryPaletteOpened = uiState.factoryPaletteOpened;
        }
        if (uiState?.width !== undefined && uiState.width !== summaryPanelState.width) {
            summaryPanelState.setWidth(uiState.width);
        }
    }

    applyUiState(readUiState());

    watch(
        () => ({
            factoryPaletteOpened: factoryPaletteState.factoryPaletteOpened,
            width: summaryPanelState.width,
        }),
        (value) => {
            localStorage.setItem(uiStateStorageKey, JSON.stringify(value));
        }
    );

    useEventListener(
        window,
        'storage',
        (storageEvent) => {
            if (storageEvent.key !== uiStateStorageKey) {
                return;
            }
            applyUiState(parseUiState(storageEvent.newValue));
        },
        { passive: true }
    );
}
