<script setup lang="ts">
import { css } from '@daxfb/styles/css';
import { hstack, vstack } from '@daxfb/styles/patterns';
import Dialog from 'primevue/dialog';
import { toRef } from 'vue';

import { useGameDataBase } from '#core/game/parser/index.js';
import { useToolbarBarStore } from '#core/stores/ToolbarBarStore.js';
import { dialogClass } from '#core/styles/Dialog.js';

const gameData = useGameDataBase();
const gameDescription = gameData.description;
const toolbarBarStore = useToolbarBarStore();

const visible = toRef(toolbarBarStore, 'showAboutDialog');

const linkClass = css({ color: 'selected.text', textDecoration: 'underline', overflowWrap: 'anywhere' });
const labelClass = css({ color: 'text.muted' });
const valueClass = css({ margin: '0', minWidth: '0', overflowWrap: 'anywhere' });

function padNumber(num: number, padding = 2) {
    return num.toString().padStart(padding, '0');
}

type MyImportMeta = {
    readonly env?: {
        readonly VITE_BUILD_TIME?: string;
        readonly VITE_VERSION?: string;
    };
};

const env = (import.meta as MyImportMeta).env;
const buildVersion = env?.VITE_VERSION ?? 'unknown';
const buildDate = env?.VITE_BUILD_TIME ? new Date(env.VITE_BUILD_TIME) : null;
const buildTime =
    buildDate && !Number.isNaN(buildDate.getTime())
        ? `${padNumber(buildDate.getFullYear(), 4)}-${padNumber(buildDate.getMonth() + 1)}-${padNumber(buildDate.getDate())}` +
          ` ${padNumber(buildDate.getHours())}:${padNumber(buildDate.getMinutes())}:${padNumber(buildDate.getSeconds())}`
        : 'unknown';
</script>

<template>
    <Dialog v-model:visible="visible" header="About" modal dismissable-mask :pt="{ root: { class: dialogClass() } }">
        <div :class="vstack({ gap: '4', width: 'full' })">
            <div :class="hstack({ gap: '3', alignItems: 'center' })">
                <img
                    src="/appicon.svg"
                    alt="daxfb-calculator logo"
                    :class="css({ flexShrink: '0', borderRadius: 'md', width: '32', height: '32' })"
                />
                <div :class="vstack({ gap: '1', minWidth: '0' })">
                    <div :class="css({ fontSize: 'lg', fontWeight: 'semibold' })">daxfb-calculator</div>
                    <div :class="css({ fontSize: 'sm', color: 'text.muted' })">
                        Calculator/Factory Planner for factory management games.
                    </div>
                    <div :class="css({ fontSize: 'sm', color: 'text.muted' })">
                        By doubleaxe (<a :class="linkClass" href="mailto:dax@xdax.ru">dax@xdax.ru</a>,
                        <a :class="linkClass" href="https://github.com/doubleaxe" target="_blank">
                            https://github.com/doubleaxe </a
                        >)
                    </div>
                </div>
            </div>

            <dl
                :class="
                    css({
                        display: 'grid',
                        gridTemplateColumns: '[max-content 1fr]',
                        columnGap: '4',
                        rowGap: '2',
                        margin: '0',
                        fontSize: 'sm',
                    })
                "
            >
                <dt :class="labelClass">Game</dt>
                <dd :class="valueClass">
                    <a v-if="gameDescription.url" :class="linkClass" :href="gameDescription.url" target="_blank">
                        {{ gameDescription.description }}
                    </a>
                    <span v-else>{{ gameDescription.description }}</span>
                </dd>

                <dt :class="labelClass">Game version</dt>
                <dd :class="valueClass">{{ gameDescription.version }}</dd>

                <dt :class="labelClass">Build version</dt>
                <dd :class="valueClass">{{ buildVersion }}</dd>

                <dt :class="labelClass">Build time</dt>
                <dd :class="valueClass">{{ buildTime }}</dd>

                <dt :class="labelClass">Change log</dt>
                <dd :class="valueClass">
                    <a
                        :class="linkClass"
                        href="https://github.com/doubleaxe/daxfb-calculator-v2/releases"
                        target="_blank"
                    >
                        https://github.com/doubleaxe/daxfb-calculator-v2/releases
                    </a>
                </dd>

                <dt :class="labelClass">Bug reports</dt>
                <dd :class="valueClass">
                    <a
                        :class="linkClass"
                        href="https://github.com/doubleaxe/daxfb-calculator-v2/issues"
                        target="_blank"
                    >
                        https://github.com/doubleaxe/daxfb-calculator-v2/issues
                    </a>
                </dd>
            </dl>
        </div>
    </Dialog>
</template>
