<script setup lang="ts">
import { cva, cx } from '@daxfb/styles/css';
import { vstack } from '@daxfb/styles/patterns';

import { useFactoryPaletteState } from '#core/stores/FactoryPaletteState.js';

const factoryPaletteState = useFactoryPaletteState();

const scrollBar = cva({
    base: {
        flex: '[1 1 0%]',
        minHeight: '0',
        overflowX: 'hidden',
        scrollbarGutter: 'stable',
    },
    variants: {
        scrollable: {
            yes: {
                'overflowY': 'auto',
                'scrollbarWidth': 'thin',
                '&::-webkit-scrollbar': { display: 'block', width: '1.5' },
            },
            no: {
                'overflowY': 'hidden',
                'scrollbarWidth': 'none',
                '&::-webkit-scrollbar': { display: 'none', width: '0' },
            },
        },
    },
});
const panelTransition = cva({
    base: {
        '&.panel-enter-active, &.panel-leave-active': {
            transition: '[transform 250ms ease, opacity 250ms ease]',
        },
        '&.panel-enter-from, &.panel-leave-to': {
            opacity: 0,
        },
        '&.panel-enter-to, &.panel-leave-from': {
            transform: 'translateX(0)',
            opacity: 1,
        },
    },
    variants: {
        placement: {
            left: {
                '&.panel-enter-from, &.panel-leave-to': {
                    transform: 'translateX(-100%)',
                },
            },
            right: {
                '&.panel-enter-from, &.panel-leave-to': {
                    transform: 'translateX(100%)',
                },
            },
        },
    },
});
</script>

<template>
    <Transition name="panel">
        <aside
            v-if="factoryPaletteState.factoryPaletteOpened"
            :class="
                cx(
                    vstack({
                        alignItems: 'stretch',
                        width: { base: '48', sm: '48', lg: '64' },
                        flexShrink: 0,
                        overflow: 'hidden',
                        borderRight: '[1px solid {colors.content.border}]',
                        paddingTop: '1',
                    }),
                    panelTransition({ placement: 'left' })
                )
            "
        >
            <!-- insert filter panel here if you want it sticky -->
            <slot name="filterPanel" />
            <div :class="scrollBar({ scrollable: factoryPaletteState.itemSearchOpened ? 'no' : 'yes' })">
                <slot name="factoryPalette" />
            </div>
        </aside>
    </Transition>
</template>
