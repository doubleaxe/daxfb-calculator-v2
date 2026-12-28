import { createGlobalState } from '@vueuse/core';
import i18next from 'i18next';
import { ref } from 'vue';

import type { GameIdType } from './GameIdStore.js';
import localesJson from './locales.json';

const DEFAULT_LOCALE = localesJson.default;
const localeStorageKey = 'daxfb-locale';

type UiLocale = {
    core: Record<string, string>;
    game: Record<GameIdType, Record<string, string>>;
    ui: Record<string, string>;
};

function detectNavigatorLanguages() {
    const found = [];
    if (typeof navigator !== 'undefined') {
        const { languages, language } = navigator;
        if (languages) {
            for (const lng of Array.from(languages)) {
                found.push(lng);
            }
        }
        if (language) {
            found.push(language);
        }
    }
    return found;
}

function createLocalization() {
    const i18n = i18next.createInstance();
    const loadedUiLocales = new Set<string>();
    const supportedUiLocales = new Map<string, string>(
        localesJson.locales?.map((obj) => [obj.locale, `./${obj.file}`]) ?? []
    );
    let uiLocaleProviders: Record<string, () => Promise<UiLocale>> = {};
    const currentGame = ref<GameIdType | undefined>();
    const loadedGameLocales = new Set<string>();
    const currentLocale = ref(DEFAULT_LOCALE);

    async function init() {
        await i18n.init({
            lng: DEFAULT_LOCALE,
            fallbackLng: DEFAULT_LOCALE,

            resources: {},
            ns: [],
            defaultNS: 'ui',

            initAsync: false,
            keySeparator: false,
            interpolation: {
                escapeValue: false,
            },
        });
        const localesJsonGlobImport = await Promise.resolve(
            import.meta.glob('./*.json', {
                base: '../locales',
                query: '?url',
                import: 'default',
            })
        ).then((i: unknown) => i as Record<string, () => Promise<UiLocale>>);
        uiLocaleProviders = localesJsonGlobImport;
        await selectInitialLocale();
    }

    async function selectInitialLocale() {
        let locale = localStorage.getItem(localeStorageKey) ?? undefined;
        if (!locale) {
            const navigatorLocales = detectNavigatorLanguages();
            locale = navigatorLocales.find((l) => supportedUiLocales.has(l));
        }
        locale ??= DEFAULT_LOCALE;
        await selectLocale(locale);
    }

    async function selectLocale(locale: string) {
        currentLocale.value = locale;
        const uiLocaleProvider = uiLocaleProviders[supportedUiLocales.get(locale) ?? ''];
        if (!loadedUiLocales.has(locale) && uiLocaleProvider) {
            const localeJson = await uiLocaleProvider();
            i18n.addResourceBundle(locale, 'ui', localeJson);
        }
    }

    return {
        init,
    };
}

export const getLocalization = createGlobalState(createLocalization);
