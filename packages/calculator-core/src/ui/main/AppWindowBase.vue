<script setup lang="ts">
import { hstack, stack, vstack } from '@daxfb/styles/patterns';

import FactoryPaletteWindow from './FactoryPaletteWindow.vue';
import SummaryWindow from './SummaryWindow.vue';
</script>

<template>
    <div
        :class="
            vstack({
                alignItems: 'stretch',
                width: 'full',
                height: 'full',
                overflow: 'hidden',
            })
        "
    >
        <header
            :class="
                hstack({
                    height: '[60px]',
                    flexShrink: 0,
                    paddingInline: '1',
                    borderBottom: '[1px solid {colors.content.border}]',
                })
            "
        >
            <slot name="toolbar" />
        </header>

        <div
            :class="
                hstack({
                    alignItems: 'stretch',
                    flex: '[1 1 0%]',
                    minWidth: '0',
                    overflow: 'hidden',
                })
            "
        >
            <FactoryPaletteWindow>
                <template #filterPanel>
                    <!-- insert filter panel here if you want it sticky -->
                    <slot name="filterPanel" />
                </template>
                <template #factoryPalette>
                    <slot name="factoryPalette" />
                </template>
            </FactoryPaletteWindow>

            <main
                :class="
                    stack({
                        flex: '[1 1 0%]',
                        minWidth: '0',
                        minHeight: '0',
                        overflow: 'hidden',
                        alignItems: 'stretch',
                        justifyContent: 'stretch',
                    })
                "
            >
                <slot name="flowChart" />
            </main>

            <SummaryWindow>
                <slot name="summaryPanel" />
            </SummaryWindow>
        </div>

        <footer :class="hstack({ alignItems: 'stretch', width: 'full', flexShrink: 0 })">
            <slot name="statusBar" />
        </footer>
    </div>
</template>
