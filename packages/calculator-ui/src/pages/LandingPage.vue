<script setup lang="ts">
import { GameIdParam, GameIds, setCurrentGameId } from '@daxfb/shared/common-utils/UrlParams.js';
import { vstack } from '@daxfb/styles/patterns';
import { prose } from '@daxfb/styles/recipes';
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
        <div />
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
