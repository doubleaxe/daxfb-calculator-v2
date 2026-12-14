<script setup lang="ts">
import { css, cva, cx } from '@daxfb/styles/css';
import { vstack } from '@daxfb/styles/patterns';
import { nextTick, ref, watch } from 'vue';

import { useSummaryPanelState } from '#core/stores/SummaryPanelState.js';

const summaryPanelState = useSummaryPanelState();
const panelWidth = ref(summaryPanelState.width);
const panelRendered = ref(summaryPanelState.width !== 0);

const panelWidthClass = cva({
    variants: {
        width: {
            0: {
                width: '0',
            },
            1: {
                width: '14',
            },
            2: {
                width: '64',
            },
        },
    },
});

watch(
    () => summaryPanelState.width,
    (val) => {
        if (val !== 0) panelRendered.value = true;
        nextTick()
            .then(() => {
                requestAnimationFrame(() => {
                    panelWidth.value = val;
                    if (val === 0) {
                        setTimeout(() => {
                            panelRendered.value = false;
                        }, 500);
                    }
                });
            })
            .catch(() => {});
    }
);
</script>

<template>
    <aside
        :class="
            cx(
                vstack({
                    boxSizing: 'borderBox',
                    alignItems: 'stretch',
                    flexShrink: 0,
                    overflow: 'hidden',
                    borderLeft: '[1px solid {colors.content.border}]',
                    paddingTop: '1',
                    transition: '[width 250ms ease]',
                }),
                panelWidthClass({ width: panelWidth })
            )
        "
    >
        <div
            v-if="panelRendered"
            :class="
                cx(
                    css({
                        'flex': '[1 1 0%]',
                        'minHeight': '0',
                        'overflowX': 'hidden',
                        'scrollbarGutter': 'stable',
                        'overflowY': 'auto',
                        'scrollbarWidth': 'thin',
                        '&::-webkit-scrollbar': { display: 'block', width: '1.5' },
                    }),
                    panelWidthClass({ width: panelWidth })
                )
            "
        >
            <slot />
        </div>
    </aside>
</template>
