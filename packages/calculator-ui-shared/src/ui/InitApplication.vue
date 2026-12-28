<script setup lang="ts">
import { useProvideDarkModeStore } from '#ui-shared/stores/DarkModeStore.js';
import { getLocalization } from '#ui-shared/stores/LocalizationStore.js';

useProvideDarkModeStore();
const { init: initLocalization } = getLocalization();
await initLocalization();
</script>

<template>
    <div id="init">
        <slot />
    </div>
</template>
