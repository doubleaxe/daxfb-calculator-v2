import type { GameItemLocaleJson } from '@daxfb/shared/types/gamedata/common.js';
import type { LocaleJsonGlobImport, LocaleProvider, LocalesJson } from '@daxfb/shared/types/locales.js';
import { createGlobalState } from '@vueuse/core';
import type { i18n as i18nType } from 'i18next';
import i18next from 'i18next';
import { computed, ref } from 'vue';

import type { GameIdType } from './GameIdStore.js';
import uiLocalesJson from './locales.json';

const DEFAULT_LOCALE = uiLocalesJson.default;
const localeStorageKey = 'daxfb-locale';

type UiLocale = {
    core: Record<string, string>;
    game: Record<GameIdType, Record<string, string>>;
    ui: Record<string, string>;
};

type SupportedLocale = {
    classifier: string | undefined;
    locale: string;
};

type SupportedLocaleWithKey = {
    key: string;
} & SupportedLocale;

type SavedLocale = Partial<SupportedLocale>;
type SavedLocales = {
    games?: Partial<Record<GameIdType, SavedLocale>>;
    last?: SavedLocale;
};

function classifierKey(locale: string, classifier: string | undefined) {
    return locale + (classifier ? `:${classifier}` : '');
}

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
    const defaultLocale = localesJson.default;
    const loadedLocales = new Map<string, { translations: Record<string, unknown> } & SupportedLocaleWithKey>();
    const supportedLocales = new Set<string>(localesJson.locales?.map((obj) => obj.locale) ?? []);
    const supportedClassifiers = new Map<string, SupportedLocaleWithKey>(
        localesJson.locales?.map((obj) => {
            const key = classifierKey(obj.locale, obj.classifier);
            return [
                key,
                {
                    locale: obj.locale,
                    classifier: obj.classifier,
                    key,
                },
            ];
        })
    );
    const localeProviderMap = new Map<string, LocaleProvider | undefined>(
        localesJson.locales?.map(
            (obj) => [classifierKey(obj.locale, obj.classifier), localeProviders[`./${obj.file}`]] as const
        ) ?? []
    );
    let selectedLocale = localesJson.default;
    // translation variant
    let selectedClassifier: string | undefined;

    async function selectLocale(locale: string, classifier?: string) {
        let localeProvider = localeProviderMap.get(classifierKey(locale, classifier));
        if (!localeProvider && classifier) {
            classifier = undefined;
            localeProvider = localeProviderMap.get(locale);
        }
        if (!localeProvider) {
            locale = defaultLocale;
            classifier = undefined;
            localeProvider = localeProviderMap.get(defaultLocale);
        }
        if (!localeProvider) {
            // impossible or bad config (maybe in index but not in file, or vice versa)
            return;
        }

        let loadedLocale = loadedLocales.get(classifierKey(locale, classifier));
        if (!loadedLocale && localeProvider) {
            const localeJsonUrl = await localeProvider();
            const response = await fetch(localeJsonUrl);
            if (!response.ok) {
                throw new Error(`HTTP error: ${response.status}`);
            }

            const localeJson: T = (await response.json()) as T;
            const key = classifierKey(locale, classifier);
            loadedLocale = { locale, classifier, translations: translationsMapper(localeJson), key };
            loadedLocales.set(key, loadedLocale);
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
        namespace,
        selectLocale,
        clear,
        selectedLocale: () => selectedLocale,
        selectedClassifier: () => selectedClassifier,
        supportedLocales,
        supportedClassifiers,
    };
}

type LocaleSelector = ReturnType<typeof createLocaleSelector>;

function createLocalization() {
    const i18n = i18next.createInstance();
    let uiLocaleSelector: LocaleSelector | undefined;
    let gameLocaleSelector: LocaleSelector | undefined;
    let savedLocales: SavedLocales | undefined;

    const selectedLocale = ref('');
    const selectedClassifier = ref<string | undefined>();
    const supportedLocales = ref(new Set<string>());
    const supportedClassifiers = ref(new Map<string, SupportedLocaleWithKey>());
    const selectedGame = ref<GameIdType | undefined>();
    const busy = ref(false);

    async function init() {
        busy.value = true;
        try {
            await _init();
        } finally {
            busy.value = false;
        }
    }
    async function _init() {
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
        window.addEventListener(
            'storage',
            (storageEvent) => {
                if (storageEvent.key !== localeStorageKey) {
                    return;
                }
                savedLocales = readLocalStorageSavedLocales(storageEvent.newValue);
            },
            { passive: true }
        );

        savedLocales = readLocalStorageSavedLocales();
        supportedLocales.value = new Set(uiLocaleSelector.supportedLocales);
        supportedClassifiers.value = new Map(uiLocaleSelector.supportedClassifiers);
        await selectInitialLocale();
    }

    function readLocalStorageSavedLocales(savedLocalesJson?: null | string) {
        savedLocalesJson ??= localStorage.getItem(localeStorageKey);
        if (!savedLocalesJson) return undefined;
        try {
            const _savedLocales = JSON.parse(savedLocalesJson) as SavedLocales;
            if (_savedLocales && typeof _savedLocales === 'object') return _savedLocales;
            return undefined;
        } catch {
            return undefined;
        }
    }

    function writeLocalStorageSavedLocales(_savedLocales: SavedLocales) {
        localStorage.setItem(localeStorageKey, JSON.stringify(_savedLocales));
    }

    async function selectInitialLocale() {
        const _selectedGame = selectedGame.value;
        const _supportedLocales = supportedLocales.value;
        let _savedLocale = savedLocales?.last;
        if (_selectedGame && savedLocales?.games?.[_selectedGame]) {
            _savedLocale = savedLocales.games[_selectedGame];
        }

        let locale = _savedLocale?.locale;
        let classifier = _savedLocale?.classifier;

        if (locale && !_supportedLocales.has(locale)) {
            locale = undefined;
            classifier = undefined;
        }
        if (!locale) {
            const navigatorLocales = detectNavigatorLanguages();
            locale = navigatorLocales.find((l) => _supportedLocales.has(l));
            classifier = undefined;
        }

        await _selectLocale(locale, classifier, true);
    }

    async function selectLocale(locale: string | undefined, classifier?: string) {
        busy.value = true;
        try {
            await _selectLocale(locale, classifier, false);
        } finally {
            busy.value = false;
        }
    }

    async function _selectLocale(locale: string | undefined, classifier: string | undefined, force: boolean) {
        const _selectedGame = selectedGame.value;
        const _supportedLocales = supportedLocales.value;
        const _supportedClassifiers = supportedClassifiers.value;
        if (locale && !_supportedLocales.has(locale)) {
            locale = undefined;
            classifier = undefined;
        }
        if (locale && classifier && !_supportedClassifiers.has(classifierKey(locale, classifier))) {
            classifier = undefined;
        }
        if (!locale) {
            locale = DEFAULT_LOCALE;
            classifier = undefined;
        }

        if (!force && selectedLocale.value === locale && selectedClassifier.value === classifier) return;

        await uiLocaleSelector?.selectLocale(locale, classifier);
        await gameLocaleSelector?.selectLocale(locale, classifier);
        selectedLocale.value = locale;
        selectedClassifier.value = classifier;

        const _savedLocale: SavedLocale = { locale, classifier };
        const _savedLocales: SavedLocales = {
            last: _savedLocale,
            games: {
                ...(savedLocales?.games ?? {}),
            },
        };
        if (_selectedGame) _savedLocales.games![_selectedGame] = _savedLocale;
        writeLocalStorageSavedLocales(_savedLocales);
        savedLocales = _savedLocales;
    }

    async function initGameLocales(
        gameId: GameIdType,
        localesJson: LocalesJson,
        localeJsonGlobImport: LocaleJsonGlobImport
    ) {
        busy.value = true;
        try {
            await _initGameLocales(gameId, localesJson, localeJsonGlobImport);
        } finally {
            busy.value = false;
        }
    }

    async function _initGameLocales(
        gameId: GameIdType,
        localesJson: LocalesJson,
        localeJsonGlobImport: LocaleJsonGlobImport
    ) {
        if (gameLocaleSelector) {
            gameLocaleSelector.clear();
            gameLocaleSelector = undefined;
        }
        gameLocaleSelector = createLocaleSelector<GameItemLocaleJson>(
            i18n,
            `game:${gameId}`,
            localesJson,
            localeJsonGlobImport,
            (array) => Object.fromEntries(array)
        );
        selectedGame.value = gameId;
        supportedLocales.value = new Set([
            ...gameLocaleSelector.supportedLocales,
            ...(uiLocaleSelector?.supportedLocales ?? []),
        ]);
        supportedClassifiers.value = new Map([
            ...gameLocaleSelector.supportedClassifiers,
            ...(uiLocaleSelector?.supportedClassifiers ?? []),
        ]);
        await selectInitialLocale();
    }

    type TOptionsType = Exclude<Parameters<i18nType['t']>[1], string>;

    function tUI(key: string, options?: TOptionsType) {
        return computed(() => {
            // make linter happy
            (() => selectedLocale.value)();
            (() => selectedClassifier.value)();

            const str = i18n.t(key, {
                ...(options ?? {}),
                lng: uiLocaleSelector?.selectedLocale,
                ns: uiLocaleSelector?.namespace,
            });
            return str;
        });
    }

    const tGame = computed(() => {
        // make linter happy
        (() => selectedLocale.value)();
        (() => selectedClassifier.value)();
        (() => selectedGame.value)();

        return (key: string, options?: TOptionsType) =>
            i18next.t(key, {
                ...(options ?? {}),
                lng: gameLocaleSelector?.selectedLocale,
                ns: gameLocaleSelector?.namespace,
            });
    });

    return {
        init,
        initGameLocales,
        selectLocale,
        busy,
        supportedClassifiers: computed(() => [...supportedClassifiers.value.values()]),
        t: tUI,
        tGame: (key: string, options?: TOptionsType) => tGame.value(key, options),
    };
}

export const getLocalization = createGlobalState(createLocalization);
