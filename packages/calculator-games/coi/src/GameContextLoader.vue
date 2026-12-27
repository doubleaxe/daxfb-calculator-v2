<script setup lang="ts">
import '@daxfb/ui-shared/types/ViteImport.js';

import { useProvideGameDataBase } from '@daxfb/core/game/parser/index.js';
import { loadGameAssets } from '@daxfb/core/utils/LoadGameAssets.js';
import useStylesInitializer from '@daxfb/core/utils/main/StylesInitializer.js';
import iconsPathDark from '@daxfb/gamedata-generated/coi/base/image-dark.png';
import iconsPathLight from '@daxfb/gamedata-generated/coi/base/image-light.png';
import type { GameDataCoiJson } from '@daxfb/shared/types/gamedata/coi.js';

import { GameDataCoiImpl } from '#game-ui-coi/game/parser/ParsedGameData.js';
import PageInitializer from '#game-ui-coi/ui/PageInitializer.vue';

const { gameJson } = await loadGameAssets<GameDataCoiJson>({
    gameJsonImport: import('@daxfb/gamedata-generated/coi/base/game.json'),
    imageJsonImport: import('@daxfb/gamedata-generated/coi/base/image.json'),
    localesJsonGlobImport: import.meta.glob('./*.json', {
        base: '../node_modules/@daxfb/gamedata-generated/src/gamedata/games/coi/base/locales',
        query: '?url',
        import: 'default',
    }),
    localesJsonImport: import('@daxfb/gamedata-generated/coi/base/locales.json'),
});
const gameData = useProvideGameDataBase(new GameDataCoiImpl(gameJson));
useStylesInitializer({ gameData, iconsPath: [iconsPathLight, iconsPathDark] });
</script>

<template>
    <PageInitializer />
</template>
