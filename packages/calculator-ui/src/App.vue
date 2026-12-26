<script setup lang="ts">
import 'vite/types/import-meta.js';

import { GameIdParam, GameIds } from '@daxfb/shared/common-utils/UrlParams.js';
import { css } from '@daxfb/styles/css';
import InitApplication from '@daxfb/ui-shared/ui/InitApplication.vue';
import ProgressSpinner from 'primevue/progressspinner';
import { computed, defineAsyncComponent, onBeforeUnmount, onErrorCaptured, onMounted, ref } from 'vue';

const hasLoaded = ref(false);
const asyncOptions = {
    delay: 200,
};

const LandingPage = defineAsyncComponent({
    loader: () => import('./pages/LandingPage.vue'),
    ...asyncOptions,
});
const CoiGamePage = defineAsyncComponent({
    loader: () => import('./pages/CoiGamePage.vue'),
    ...asyncOptions,
});

function getGameId() {
    return new URLSearchParams(window.location.search).get(GameIdParam);
}

const gameId = ref<null | string>(getGameId());
const fatalError = ref<Error | null>(null);

function updateGameId() {
    gameId.value = getGameId();
}

onMounted(() => {
    window.addEventListener('popstate', updateGameId);
});

onBeforeUnmount(() => {
    window.removeEventListener('popstate', updateGameId);
});

const pageComponent = computed(() => {
    const _gameId = gameId.value;
    if (!_gameId) return LandingPage;
    switch (_gameId) {
        case GameIds.COI:
            return CoiGamePage;
    }
    return LandingPage;
});

onErrorCaptured((err) => {
    if (hasLoaded.value) {
        return true;
    }
    fatalError.value = err;
    return false;
});
</script>

<template>
    <InitApplication>
        <div v-if="fatalError">Failed to load: {{ fatalError.message }}</div>
        <Suspense v-else @resolve="hasLoaded = true">
            <component :is="pageComponent" />
            <template #fallback>
                <div
                    :class="
                        css({
                            width: 'full',
                            height: 'full',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                        })
                    "
                >
                    <ProgressSpinner />
                </div>
            </template>
        </Suspense>
    </InitApplication>
</template>
