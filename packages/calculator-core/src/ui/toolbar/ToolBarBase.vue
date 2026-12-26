<script setup lang="ts">
import { useHistoryManager } from '@daxfb/core/game/actions/index.js';
import { GameIdParam, getCurrentGameId } from '@daxfb/shared/common-utils/UrlParams.js';
import { css } from '@daxfb/styles/css';
import { hstack } from '@daxfb/styles/patterns';
import { useDarkModeStore } from '@daxfb/ui-shared/stores/DarkModeStore.js';
import {
    PhArrowSquareIn,
    PhArrowUUpLeft,
    PhArrowUUpRight,
    PhHouse,
    PhList,
    PhListBullets,
    PhMoon,
    PhShareFat,
    PhSun,
    PhX,
} from '@phosphor-icons/vue';
import { useEventListener } from '@vueuse/core';
import Button from 'primevue/button';
import Divider from 'primevue/divider';
import { ref } from 'vue';

import { useFactoryPaletteState } from '#core/stores/FactoryPaletteState.js';
import { type SummaryPanelWidthType, useSummaryPanelState } from '#core/stores/SummaryPanelState.js';

import AboutDialogBase from './dialog/AboutDialogBase.vue';
import ExportFlowChartDialog from './dialog/ExportFlowChartDialog.vue';
import ImportFlowChartDialog from './dialog/ImportFlowChartDialog.vue';
import ToolBarMenuBase from './ToolBarMenuBase.vue';

const factoryPaletteState = useFactoryPaletteState();
const summaryPanelState = useSummaryPanelState();
const isDark = useDarkModeStore();
const historyManager = useHistoryManager();

const exportDialogVisible = ref(false);
const importDialogVisible = ref(false);
const homeReference = `${[location.protocol, '//', location.host, location.pathname].join(
    ''
)}?${GameIdParam}=${getCurrentGameId()}`;

function isEditableTarget(target: EventTarget | null) {
    if (!(target instanceof HTMLElement)) return false;
    return target.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName);
}

function handleKeydown(evt: KeyboardEvent) {
    if (!evt.ctrlKey || evt.altKey || evt.metaKey) return;
    if (evt.key.toLowerCase() !== 'z') return;
    if (isEditableTarget(evt.target)) return;

    if (evt.shiftKey) {
        if (!historyManager.canRedo) return;
        historyManager.redo();
    } else {
        if (!historyManager.canUndo) return;
        historyManager.undo();
    }
    evt.preventDefault();
}

useEventListener(window, 'keydown', handleKeydown);

function toggleSummary() {
    summaryPanelState.setWidth(((summaryPanelState.width + 1) % 3) as SummaryPanelWidthType);
}
</script>

<template>
    <div :class="hstack({ alignItems: 'center', paddingInline: '1', flex: '[1 1 0%]' })">
        <div :class="hstack()">
            <Button
                aria-label="Toggle palette"
                severity="contrast"
                variant="text"
                rounded
                @click="factoryPaletteState.toggleFactoryPalette()"
            >
                <template #icon>
                    <PhX v-if="factoryPaletteState.factoryPaletteOpened" />
                    <PhList v-else />
                </template>
            </Button>
        </div>
        <div :class="hstack({ flex: '[1 1 0%]' })"></div>
        <div :class="hstack()">
            <Button
                aria-label="Open another window"
                severity="contrast"
                variant="text"
                rounded
                as="a"
                :href="homeReference"
                target="_blank"
            >
                <template #icon>
                    <PhHouse />
                </template>
            </Button>
            <Button
                aria-label="Import flow chart"
                severity="contrast"
                variant="text"
                rounded
                @click="importDialogVisible = true"
            >
                <template #icon>
                    <PhArrowSquareIn />
                </template>
            </Button>
            <Button
                aria-label="Export flow chart"
                severity="contrast"
                variant="text"
                rounded
                @click="exportDialogVisible = true"
            >
                <template #icon>
                    <PhShareFat />
                </template>
            </Button>
            <Divider layout="vertical" />
            <Button
                aria-label="Undo"
                severity="contrast"
                variant="text"
                rounded
                :disabled="!historyManager.canUndo"
                @click="historyManager.undo()"
            >
                <template #icon>
                    <PhArrowUUpLeft />
                </template>
            </Button>
            <Button
                aria-label="Redo"
                severity="contrast"
                variant="text"
                rounded
                :disabled="!historyManager.canRedo"
                @click="historyManager.redo()"
            >
                <template #icon>
                    <PhArrowUUpRight />
                </template>
            </Button>
            <Divider layout="vertical" />
            <Button
                :class="css({ color: isDark ? 'yellow.300' : 'blue.600' })"
                aria-label="Toggle color scheme"
                severity="contrast"
                variant="text"
                rounded
                @click="isDark = !isDark"
            >
                <template #icon>
                    <PhSun v-if="isDark" />
                    <PhMoon v-else />
                </template>
            </Button>
            <Button aria-label="Toggle summary" severity="contrast" variant="text" rounded @click="toggleSummary()">
                <template #icon>
                    <PhListBullets />
                </template>
            </Button>
            <slot name="menu">
                <ToolBarMenuBase />
            </slot>
        </div>
    </div>
    <slot name="aboutDialog">
        <AboutDialogBase />
    </slot>
    <ImportFlowChartDialog v-model="importDialogVisible" />
    <ExportFlowChartDialog v-model="exportDialogVisible" />
</template>
