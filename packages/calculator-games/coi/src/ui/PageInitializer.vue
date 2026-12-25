<script setup lang="ts">
import DragAndDropInitializer from '@daxfb/core/ui/main/DragAndDropInitializer.vue';
import FlowChartInitializer from '@daxfb/core/ui/main/FlowChartInitializer.vue';
import useInternalStoresInitializer from '@daxfb/core/utils/main/InternalStoresInitializer.js';
import useStylesInitializer from '@daxfb/core/utils/main/StylesInitializer.js';
import iconsPathDark from '@daxfb/gamedata-generated/coi/base/coi-image-dark.png';
import iconsPathLight from '@daxfb/gamedata-generated/coi/base/coi-image-light.png';

import { flowChartModelCoiFactory } from '#game-ui-coi/game/model/index.js';
import { useGameData } from '#game-ui-coi/game/parser/index.js';

import AppWindow from './AppWindow.vue';

const gameData = useGameData();
const flowChartModel = flowChartModelCoiFactory(gameData);
useStylesInitializer({ gameData, iconsPath: [iconsPathLight, iconsPathDark] });
useInternalStoresInitializer({
    gameData,
    flowChartModel,
});
</script>

<template>
    <DragAndDropInitializer>
        <FlowChartInitializer>
            <AppWindow />
        </FlowChartInitializer>
    </DragAndDropInitializer>
</template>
