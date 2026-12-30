<script setup lang="ts">
import { hstack, vstack } from '@daxfb/styles/patterns';
import { prose } from '@daxfb/styles/recipes';
import { GameIdParam, GameIds, setCurrentGameId } from '@daxfb/ui-shared/stores/GameIdStore.js';
import DarkModeToggle from '@daxfb/ui-shared/ui/DarkModeToggle.vue';
import LocaleSelector from '@daxfb/ui-shared/ui/LocaleSelector.vue';
import Panel from 'primevue/panel';

setCurrentGameId(undefined);
</script>

<template>
    <div
        :class="
            vstack({
                minHeight: 'full',
                justifyContent: 'space-between',
                padding: '6',
            })
        "
    >
        <div :class="hstack({ justifyContent: 'flex-end', alignItems: 'center', width: 'full', gap: '2' })">
            <LocaleSelector />
            <DarkModeToggle />
        </div>
        <Panel
            :class="
                vstack({
                    width: 'full',
                    maxWidth: '96',
                })
            "
        >
            <div :class="prose()">
                <h1>Select Game</h1>

                <ul>
                    <li>
                        <a :href="`?${GameIdParam}=${GameIds.COI}`">Captain of Industry</a>
                    </li>
                </ul>
            </div>
        </Panel>
        <footer>Extra small text</footer>
    </div>
</template>
