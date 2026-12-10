<script setup lang="ts">
import GameContextLoader from '@daxfb/games.coi/GameContextLoader.vue';
import { GameIds, setCurrentGameId } from '@daxfb/shared/common-utils/UrlParams.js';

setCurrentGameId(GameIds.COI);
</script>

<template>
    <GameContextLoader />
</template>
