<script setup lang="ts">
import GameContextLoader from '@daxfb/games.coi/GameContextLoader.vue';
import { GameIds, setCurrentGameId } from '@daxfb/ui-shared/stores/GameIdStore.js';

setCurrentGameId(GameIds.COI);
</script>

<template>
    <GameContextLoader />
</template>
