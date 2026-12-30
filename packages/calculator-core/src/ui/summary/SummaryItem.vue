<script setup lang="ts">
import { css, cva } from '@daxfb/styles/css';
import { hstack, vstack } from '@daxfb/styles/patterns';
import { getLocalization } from '@daxfb/ui-shared/stores/LocalizationStore.js';
import { computed } from 'vue';

import type { SummaryItem as SummaryItemModel } from '#core/game/model/summary.js';
import { useFilterStoreBase } from '#core/stores/FilterStoreBase.js';
import { formatNumber } from '#core/utils/format.js';

import GameIcon from '../components/GameIcon.vue';

const {
    compact = false,
    format = true,
    item,
} = defineProps<{
    compact?: boolean;
    format?: boolean;
    item: SummaryItemModel;
}>();

const filter = useFilterStoreBase();
const { gameTranslation } = getLocalization();

const isFiltered = computed(() => filter.key === item.item.key);
const totalCount = computed(() => {
    const value = item.totalCount;
    if (!value) return '';
    return format ? formatNumber(value) : String(value);
});

const iconButtonCva = cva({
    base: {
        padding: '0',
        border: '[2px solid transparent]',
        borderRadius: 'lg',
        backgroundColor: 'transparent',
        cursor: 'pointer',
        transition: '[all 0.2s ease]',
    },
    variants: {
        selected: {
            yes: {
                _light: {
                    borderColor: 'selected.border',
                    boxShadow: '[0 4px 12px {colors.blue.400/60}]',
                },
                _dark: {
                    borderColor: 'selected.border',
                    boxShadow: '[0 4px 12px {colors.blue.600/60}]',
                },
            },
            no: {
                _hover: {
                    _light: {
                        borderColor: 'blue.300/50',
                        boxShadow: '[0 4px 12px {colors.blue.300/60}]',
                    },
                    _dark: {
                        borderColor: 'blue.700/50',
                        boxShadow: '[0 4px 12px {colors.blue.700/60}]',
                    },
                },
            },
        },
    },
});

function filterForSummary() {
    if (filter.key !== item.item.key) {
        filter.setKey(item.item.key);
    } else {
        filter.setKey(undefined);
    }
}
</script>

<template>
    <div
        :class="
            compact
                ? vstack({ alignItems: 'center', gap: '0.5', paddingBlock: '1' })
                : hstack({ alignItems: 'center', gap: '2', paddingInline: '2', paddingBlock: '1' })
        "
    >
        <button
            type="button"
            :class="iconButtonCva({ selected: isFiltered ? 'yes' : 'no' })"
            :aria-label="gameTranslation(item.item.key)"
            :aria-pressed="isFiltered"
            @click.stop="filterForSummary()"
        >
            <GameIcon :image="item.item.image" />
        </button>
        <div
            v-if="compact"
            :class="css({ fontSize: 'xs', lineHeight: 'tight', color: 'text.muted', whiteSpace: 'nowrap' })"
        >
            {{ totalCount }}
        </div>
        <span v-else :class="css({ fontSize: 'sm', lineHeight: 'tight', minWidth: '0', whiteSpace: 'normal' })">
            {{ totalCount }} {{ gameTranslation(item.item.key) }}
        </span>
    </div>
</template>
