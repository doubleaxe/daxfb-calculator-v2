import type { InterfaceOf, Values } from '@daxfb/shared/types/UtilityTypes.js';
import { createInjectionState } from '@vueuse/core';
import { reactive } from 'vue';

export const SummaryPanelWidth = {
    none: 0,
    tiny: 1,
    wide: 2,
} as const;

export type SummaryPanelWidthType = Values<typeof SummaryPanelWidth>;

export class SummaryPanelStateImpl {
    width: SummaryPanelWidthType = SummaryPanelWidth.none;

    setWidth(width: SummaryPanelWidthType) {
        this.width = width;
    }
}

export type SummaryPanelState = InterfaceOf<SummaryPanelStateImpl>;

const [useProvideSummaryPanelState, _useSummaryPanelState] = createInjectionState(
    (summaryPanelState: SummaryPanelState): SummaryPanelState => reactive(summaryPanelState)
);

export { useProvideSummaryPanelState };
export function useSummaryPanelState() {
    const summaryPanelState = _useSummaryPanelState();
    if (!summaryPanelState) {
        throw new Error('SummaryPanelState is not provided');
    }
    return summaryPanelState;
}
