import type { LocaleJsonGlobImport, LocaleProvider, LocalesJson } from '@daxfb/shared/types/locales.js';
import { createGlobalState } from '@vueuse/core';
import type { i18n as i18nType } from 'i18next';
import i18next from 'i18next';
import { ref } from 'vue';

import type { GameIdType } from './GameIdStore.js';
import uiLocalesJson from './locales.json';

const DEFAULT_LOCALE = uiLocalesJson.default;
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

function createLocaleSelector<T>(
    i18n: i18nType,
    namespace: string,
    localesJson: LocalesJson,
    localeProviders: LocaleJsonGlobImport,
    translationsMapper: (obj: T) => Record<string, unknown>
) {
    function classifierSuffix(locale: string, classifier: string | undefined) {
        return locale + (classifier ? `:${classifier}` : '');
    }
    const defaultLocale = localesJson.default;
    const loadedLocales = new Map<
        string,
        { classifier: string | undefined; locale: string; translations: Record<string, unknown> }
    >();
    const supportedLocales = new Set<string>(localesJson.locales?.map((obj) => obj.locale) ?? []);
    const localeProviderMap = new Map<string, LocaleProvider | undefined>(
        localesJson.locales?.map(
            (obj) => [classifierSuffix(obj.locale, obj.classifier), localeProviders[`./${obj.file}`]] as const
        ) ?? []
    );
    let selectedLocale = localesJson.default;
    // translation variant
    let selectedClassifier: string | undefined;

    async function selectLocale(locale: string, classifier?: string) {
        let localeProvider = localeProviderMap.get(classifierSuffix(locale, classifier));
        if (!localeProvider && classifier) {
            classifier = undefined;
            localeProvider = localeProviderMap.get(locale);
        }
        if (!localeProvider) {
            locale = defaultLocale;
            localeProvider = localeProviderMap.get(defaultLocale);
        }
        if (!localeProvider) {
            // impossible or bad config (maybe in index but not in file, or vice versa)
            return;
        }

        let loadedLocale = loadedLocales.get(classifierSuffix(locale, classifier));
        if (!loadedLocale && localeProvider) {
            const localeJsonUrl = await localeProvider();
            const response = await fetch(localeJsonUrl);
            if (!response.ok) {
                throw new Error(`HTTP error: ${response.status}`);
            }

            const localeJson: T = (await response.json()) as T;
            loadedLocale = { locale, classifier, translations: translationsMapper(localeJson) };
            loadedLocales.set(classifierSuffix(locale, classifier), loadedLocale);
        }
        if (!loadedLocale) {
            return;
        }
        i18n.addResourceBundle(locale, namespace, loadedLocale.translations);
        selectedLocale = locale;
        selectedClassifier = classifier;
    }

    function clear() {
        for (const locale of loadedLocales.values()) {
            i18n.removeResourceBundle(locale.locale, namespace);
        }
        loadedLocales.clear();
    }

    return {
        selectLocale,
        clear,
        selectedLocale: () => selectedLocale,
        selectedClassifier: () => selectedClassifier,
        isLocaleSupported: (locale: string) => supportedLocales.has(locale),
    };
}

type LocaleSelector = ReturnType<typeof createLocaleSelector>;

function createLocalization() {
    const i18n = i18next.createInstance();
    let uiLocaleSelector: LocaleSelector | undefined;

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
        const localeJsonGlobImport = await Promise.resolve(
            import.meta.glob('./*.json', {
                base: '../locales',
                query: '?url',
                import: 'default',
            })
        ).then((i: unknown) => i as LocaleJsonGlobImport);
        uiLocaleSelector = createLocaleSelector<UiLocale>(
            i18n,
            'ui',
            uiLocalesJson,
            localeJsonGlobImport,
            (obj) => obj
        );
        await selectInitialLocale();
    }

    async function selectInitialLocale() {
        let locale = localStorage.getItem(localeStorageKey) ?? undefined;
        if (!locale) {
            const navigatorLocales = detectNavigatorLanguages();
            locale = navigatorLocales.find((l) => uiLocaleSelector?.isLocaleSupported(l));
        }
        locale ??= DEFAULT_LOCALE;
        await selectLocale(locale);
    }

    async function selectLocale(locale: string) {
        currentLocale.value = locale;
        await uiLocaleSelector?.selectLocale(locale);
    }

    return {
        init,
    };
}

export const getLocalization = createGlobalState(createLocalization);
