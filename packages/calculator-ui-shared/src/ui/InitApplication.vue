<script setup lang="ts">
import { useProvideDarkModeStore } from '#ui-shared/stores/DarkModeStore.js';

useProvideDarkModeStore();
</script>

<template>
    <div id="init">
        <slot />
    </div>
</template>
