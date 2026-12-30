<script setup lang="ts">
import { css } from '@daxfb/styles/css';
import Select from 'primevue/select';
import { computed } from 'vue';

import { getLocalization } from '#ui-shared/stores/LocalizationStore.js';
import type { SupportedLocaleWithKey } from '#ui-shared/stores/LocalizationUtils.js';

const { busy, selectLocale, selectedLocale, supportedClassifiers } = getLocalization();

function toCapitalCase(text: string) {
    return text.toLocaleLowerCase().replace(/(^|[\s\-()])(\p{L})/gu, (_, prefix: string, char: string) => {
        return prefix + char.toLocaleUpperCase();
    });
}

function localeLabel({ locale, classifier }: SupportedLocaleWithKey) {
    let localeName = locale;
    try {
        localeName = new Intl.DisplayNames([locale], { type: 'language' }).of(locale) ?? locale;
    } catch {
        localeName = locale;
    }
    const label = toCapitalCase(localeName);
    return classifier ? `${label} (${toCapitalCase(classifier)})` : label;
}

const options = computed(() =>
    supportedClassifiers.value.map((option) => ({
        ...option,
        label: localeLabel(option),
    }))
);

const selectedKey = computed({
    get: () => selectedLocale.value.key,
    set: (key: string) => {
        const option = supportedClassifiers.value.find((item) => item.key === key);
        if (!option) return;
        selectLocale(option.locale, option.classifier).catch(() => {});
    },
});
</script>

<template>
    <Select
        v-model="selectedKey"
        :class="css({ maxWidth: '[12rem]' })"
        :options="options"
        option-label="label"
        option-value="key"
        size="small"
        aria-label="Language"
        placeholder="Loading..."
        :loading="busy"
    />
</template>
