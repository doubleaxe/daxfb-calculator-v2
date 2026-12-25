<script setup lang="ts">
import { useProvideGameDataBase } from '@daxfb/core/game/parser/index.js';
import type { GameDataCoiJson } from '@daxfb/shared/types/gamedata/coi.js';
import type { GameItemImagesJson } from '@daxfb/shared/types/gamedata/common.js';

import { GameDataCoiImpl } from '#game-ui-coi/game/parser/ParsedGameData.js';
import PageInitializer from '#game-ui-coi/ui/PageInitializer.vue';

async function loadAssets() {
    const gameDataImport = import('@daxfb/gamedata-generated/coi/base/game.json').then(
        (i: unknown) => (i as { default: GameDataCoiJson }).default
    );
    const gameImagesImport = import('@daxfb/gamedata-generated/coi/base/image.json').then(
        (i: unknown) => (i as { default: GameItemImagesJson }).default
    );
    const [gameData, gameImages] = await Promise.all([gameDataImport, gameImagesImport]);

    gameData.images = gameImages.images;
    return gameData;
}

const gameDataJson = await loadAssets();
useProvideGameDataBase(new GameDataCoiImpl(gameDataJson));
</script>

<template>
    <PageInitializer />
</template>
