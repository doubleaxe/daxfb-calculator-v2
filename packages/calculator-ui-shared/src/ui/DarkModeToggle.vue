<script setup lang="ts">
import { css } from '@daxfb/styles/css';
import { PhMoon, PhSun } from '@phosphor-icons/vue';
import Button from 'primevue/button';

import { useDarkModeStore } from '#ui-shared/stores/DarkModeStore.js';

const isDark = useDarkModeStore();
</script>

<template>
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
</template>
