<script setup lang="ts">
import { css } from '@daxfb/styles/css';
import { useDarkModeStore } from '@daxfb/ui-shared/stores/DarkModeStore.js';
import { BaseEdge, getBezierPath } from '@xyflow/vue';
import { computed } from 'vue';

import { useFlowChartModelBase } from '#core/game/model/index.js';
import type { FactoryEdgeInstanceProps } from '#core/types/flowchart/edge/types.js';
import { FactoryEdgeDataAttribute } from '#core/types/flowchart/types.js';

// eslint-disable-next-line vue/no-unused-properties
const props = defineProps<FactoryEdgeInstanceProps>();
defineOptions({
    inheritAttrs: false,
});

const flowChartModel = useFlowChartModelBase();
const isDark = useDarkModeStore();
const data = computed(() => flowChartModel.linkById(props.id));
const color = computed(() => data.value?.getColor(isDark.value));

const edgePath = computed(() => {
    const [path] = getBezierPath({
        sourceX: props.sourceX,
        sourceY: props.sourceY,
        sourcePosition: props.sourcePosition,
        targetX: props.targetX,
        targetY: props.targetY,
        targetPosition: props.targetPosition,
    });
    return path;
});
</script>

<template>
    <BaseEdge
        v-if="data"
        :class="
            css({
                stroke: 'text',
                strokeWidth: 'var(--game-icon-size-quarter)',
                fill: 'none',
            })
        "
        :style="{ stroke: color }"
        :path="edgePath"
        v-bind="{ [FactoryEdgeDataAttribute]: '' }"
    />
</template>
