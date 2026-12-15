<script setup lang="ts">
import { css } from '@daxfb/styles/css';
import { hstack, vstack } from '@daxfb/styles/patterns';
import { PhSignIn, PhSignOut, PhWrench } from '@phosphor-icons/vue';
import { type Component, computed } from 'vue';

import { useFlowChartModelBase } from '#core/game/model/index.js';
import { calculateSummary, type SummaryTotals, SummaryType, type SummaryTypeType } from '#core/game/model/summary.js';
import { SummaryPanelWidth, useSummaryPanelState } from '#core/stores/SummaryPanelState.js';

import SummaryItem from './SummaryItem.vue';

const flowChartModel = useFlowChartModelBase();
const summaryPanelState = useSummaryPanelState();

const compact = computed(() => summaryPanelState.width === SummaryPanelWidth.tiny);

const summaryTitle: Record<SummaryTypeType, { icon: Component; title: string }> = {
    [SummaryType.Input]: {
        icon: PhSignIn,
        title: 'Input',
    },
    [SummaryType.Output]: {
        icon: PhSignOut,
        title: 'Output',
    },
    [SummaryType.Cost]: {
        icon: PhWrench,
        title: 'Build Cost',
    },
};

const summary = computed<SummaryTotals>(() => {
    const generations = flowChartModel.factoriesGeneration + flowChartModel.linksGeneration;
    return generations >= 0 ? calculateSummary(flowChartModel) : [];
});
</script>

<template>
    <div :class="vstack({ alignItems: 'stretch', width: 'full' })">
        <template v-for="{ summaryType, totals } in summary" :key="summaryType">
            <div
                :class="
                    vstack({
                        alignItems: 'stretch',
                        paddingInline: compact ? '0' : '2',
                        paddingBlock: '1',
                        borderBottom: '[1px solid {colors.content.border}]',
                    })
                "
            >
                <div
                    :class="
                        hstack({
                            alignItems: 'stretch',
                            justifyContent: 'center',
                            gap: '0.5',
                            paddingBlock: compact ? '1' : '0.5',
                        })
                    "
                >
                    <component
                        :is="summaryTitle[summaryType].icon"
                        :class="css({ width: '6', height: '6', color: 'primary', flexShrink: '0' })"
                    />
                    <div
                        v-if="!compact"
                        :class="css({ fontSize: 'md', fontWeight: 'bold', color: 'primary', lineHeight: 'tight' })"
                    >
                        {{ summaryTitle[summaryType].title }}
                    </div>
                </div>
            </div>
            <div
                v-for="total in totals"
                :key="total.type"
                :class="vstack({ alignItems: 'stretch', borderBottom: '[1px solid {colors.content.border}]' })"
            >
                <SummaryItem
                    v-for="item in total.items"
                    :key="item.item.key"
                    :item="item"
                    :compact="compact"
                    :format="summaryType !== SummaryType.Cost"
                />
            </div>
        </template>
    </div>
</template>
