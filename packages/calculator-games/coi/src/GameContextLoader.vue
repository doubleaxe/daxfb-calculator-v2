<script setup lang="ts">
import { useProvideGameDataBase } from '@daxfb/core/game/parser/index.js';
import type { GameDataCoiJson } from '@daxfb/shared/types/gamedata/coi.js';
import type { GameItemImagesJson, GameItemLocaleJson } from '@daxfb/shared/types/gamedata/common.js';

import { GameDataCoiImpl } from '#game-ui-coi/game/parser/ParsedGameData.js';
import PageInitializer from '#game-ui-coi/ui/PageInitializer.vue';

async function loadAssets() {
    const gameDataImport = import('@daxfb/gamedata-generated/coi/base/coi-game.json').then(
        (i: unknown) => (i as { default: GameDataCoiJson }).default
    );
    const gameImagesImport = import('@daxfb/gamedata-generated/coi/base/coi-image.json').then(
        (i: unknown) => (i as { default: GameItemImagesJson }).default
    );
    const gameLocaleImport = import('@daxfb/gamedata-generated/coi/base/locales/coi-en.json').then(
        (i: unknown) => (i as { default: GameItemLocaleJson }).default
    );
    const [gameData, gameImages, gameLocale] = await Promise.all([gameDataImport, gameImagesImport, gameLocaleImport]);

    gameData.images = gameImages.images;
    gameData.locale = gameLocale;
    return gameData;
}

const gameDataJson = await loadAssets();
useProvideGameDataBase(new GameDataCoiImpl(gameDataJson));
</script>

<template>
    <PageInitializer />
</template>
