<script setup lang="ts">
import { PhDotsThreeVertical, PhInfo } from '@phosphor-icons/vue';
import Button from 'primevue/button';
import Menu, { type MenuMethods } from 'primevue/menu';
import type { MenuItem } from 'primevue/menuitem';
import { computed, useTemplateRef } from 'vue';

import { useToolbarBarStore } from '#core/stores/ToolbarBarStore.js';

const toolbarBarStore = useToolbarBarStore();
const menu = useTemplateRef<MenuMethods | null>('menu');

const items = computed<MenuItem[]>(() => [
    {
        label: 'About',
        iconComponent: PhInfo,
        command: () => {
            toolbarBarStore.showAboutDialog = true;
        },
    },
]);

function toggle(evt: Event) {
    menu.value?.toggle(evt);
}
</script>

<template>
    <Button severity="contrast" variant="text" rounded aria-label="Menu" @click="toggle">
        <template #icon>
            <PhDotsThreeVertical />
        </template>
    </Button>
    <Menu ref="menu" :model="items" popup>
        <template #itemicon="{ item }">
            <component :is="item['iconComponent']" />
        </template>
    </Menu>
</template>
