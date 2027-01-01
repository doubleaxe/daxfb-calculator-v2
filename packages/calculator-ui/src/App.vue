<script setup lang="ts">
import { css } from '@daxfb/styles/css';
import { GameIdParam, GameIds } from '@daxfb/ui-shared/stores/GameIdStore.js';
import InitApplication from '@daxfb/ui-shared/ui/InitApplication.vue';
import ProgressSpinner from 'primevue/progressspinner';
import { computed, defineAsyncComponent, onBeforeUnmount, onErrorCaptured, onMounted, ref } from 'vue';

import _LandingPage from './pages/LandingPage.vue';

const hasLoaded = ref(false);
const asyncOptions = {
    delay: 200,
};

const LandingPage = defineAsyncComponent({
    loader: () => Promise.resolve(_LandingPage),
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
    <div v-if="fatalError">Failed to load: {{ fatalError.message }}</div>
    <Suspense v-else @resolve="hasLoaded = true">
        <InitApplication>
            <component :is="pageComponent" />
        </InitApplication>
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
</template>
