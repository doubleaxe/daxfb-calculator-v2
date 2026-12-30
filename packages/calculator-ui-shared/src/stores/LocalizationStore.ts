import { freezeMap } from '@daxfb/shared/common-utils/CollectionUtils.js';
import type { GameItemLocaleJson } from '@daxfb/shared/types/gamedata/common.js';
import type { LocaleJsonGlobImport, LocaleProvider, LocalesJson } from '@daxfb/shared/types/locales.js';
import { createGlobalState } from '@vueuse/core';
import type { i18n as i18nType } from 'i18next';
import i18next from 'i18next';
import { computed, ref } from 'vue';

import type { GameIdType } from './GameIdStore.js';
import uiLocalesJson from './locales.json';
import type { SavedLocale, SavedLocales, SupportedLocaleWithKey } from './LocalizationUtils.js';
import { chooseLocale, classifierKey, detectNavigatorLanguages, toAllSupportedLocales } from './LocalizationUtils.js';

const DEFAULT_LOCALE = uiLocalesJson.default;
const localeStorageKey = 'daxfb-locale';

type UiLocale = {
    core: Record<string, string>;
    game: Record<GameIdType, Record<string, string>>;
    ui: Record<string, string>;
};

type LoadedLocale<T> = { translations: T } & SupportedLocaleWithKey;

function createBaseLocaleSelector<T>(
    namespace: string,
    localesJson: LocalesJson,
    localeProviders: LocaleJsonGlobImport,
    _selectLocale: (loadedLocale: LoadedLocale<T>) => Promise<void> | void
) {
    type SupportedLocaleWithProvider = { provider: LocaleProvider | undefined } & SupportedLocaleWithKey;

    const defaultLocale = localesJson.default;
    const loadedLocales = new Map<string, LoadedLocale<T>>();
    const localeProviderMap = new Map<string, SupportedLocaleWithProvider>(
        localesJson.locales?.map((obj) => {
            const key = classifierKey(obj.locale, obj.classifier);
            const value: SupportedLocaleWithProvider = {
                locale: obj.locale,
                classifier: obj.classifier,
                key,
                provider: localeProviders[`./${obj.file}`],
            };
            return [key, value];
        }) ?? []
    );
    const supportedClassifiers = freezeMap(
        new Map<string, SupportedLocaleWithKey>(
            [...localeProviderMap.values()].map((val) => [
                val.key,
                { locale: val.locale, classifier: val.classifier, key: val.key },
            ])
        )
    );
    const supportedLocales = freezeMap(toAllSupportedLocales(localeProviderMap));

    let selectedLocale = localesJson.default;
    // translation variant
    let selectedClassifier: string | undefined;

    async function selectLocale(locale: string, classifier?: string) {
        const localeProvider = chooseLocale([{ locale, classifier }, { locale: defaultLocale }], supportedLocales);
        if (!localeProvider?.provider) {
            // impossible or bad config (maybe in index but not in file, or vice versa)
            return;
        }

        let loadedLocale = loadedLocales.get(localeProvider.key);
        if (!loadedLocale) {
            const localeJsonUrl = await localeProvider.provider();
            const response = await fetch(localeJsonUrl);
            if (!response.ok) {
                throw new Error(`HTTP error: ${response.status}`);
            }

            const localeJson: T = (await response.json()) as T;
            const key = classifierKey(locale, classifier);
            loadedLocale = {
                locale: localeProvider.locale,
                classifier: localeProvider.classifier,
                key: localeProvider.key,
                translations: localeJson,
            };
            loadedLocales.set(key, loadedLocale);
        }
        if (!loadedLocale) {
            return;
        }
        selectedLocale = loadedLocale.locale;
        selectedClassifier = loadedLocale.classifier;
        await _selectLocale(loadedLocale);
    }

    return {
        namespace,
        selectLocale,
        loadedLocales,
        selectedLocale: () => selectedLocale,
        selectedClassifier: () => selectedClassifier,
        supportedLocales,
        supportedClassifiers,
        defaultLocale,
    };
}

function createUiLocaleSelector(
    i18n: i18nType,
    namespace: string,
    localesJson: LocalesJson,
    localeProviders: LocaleJsonGlobImport
) {
    const base = createBaseLocaleSelector<UiLocale>(namespace, localesJson, localeProviders, (loadedLocale) => {
        i18n.addResourceBundle(loadedLocale.locale, namespace, loadedLocale.translations);
    });

    function clear() {
        for (const locale of base.loadedLocales.values()) {
            i18n.removeResourceBundle(locale.locale, namespace);
        }
        base.loadedLocales.clear();
    }

    return {
        namespace,
        selectLocale: base.selectLocale,
        clear,
        selectedLocale: base.selectedLocale,
        selectedClassifier: base.selectedClassifier,
        supportedClassifiers: base.supportedClassifiers,
        defaultLocale: base.defaultLocale,
    };
}

type UiLocaleSelector = ReturnType<typeof createUiLocaleSelector>;

function createGameLocaleSelector(namespace: string, localesJson: LocalesJson, localeProviders: LocaleJsonGlobImport) {
    type TranslatedString = { label: string; lowerLabel: string };
    let gameTranslations = freezeMap(new Map<string, TranslatedString>());

    const base = createBaseLocaleSelector<GameItemLocaleJson>(
        namespace,
        localesJson,
        localeProviders,
        (loadedLocale) => {
            gameTranslations = freezeMap(
                new Map<string, TranslatedString>(
                    loadedLocale.translations.map(([k, v]) => [k, { label: v, lowerLabel: v.toLocaleLowerCase() }])
                )
            );
        }
    );

    function clear() {
        gameTranslations = freezeMap(new Map<string, TranslatedString>());
        base.loadedLocales.clear();
    }

    return {
        namespace,
        selectLocale: base.selectLocale,
        clear,
        gameTranslations: () => gameTranslations,
        selectedLocale: base.selectedLocale,
        selectedClassifier: base.selectedClassifier,
        supportedClassifiers: base.supportedClassifiers,
        defaultLocale: base.defaultLocale,
    };
}

type GameLocaleSelector = ReturnType<typeof createGameLocaleSelector>;

function createLocalization() {
    const i18n = i18next.createInstance();
    let uiLocaleSelector: UiLocaleSelector | undefined;
    let gameLocaleSelector: GameLocaleSelector | undefined;
    let savedLocales: SavedLocales | undefined;

    const selectedLocale = ref<SupportedLocaleWithKey>({
        locale: '',
        key: '',
        classifier: undefined,
    });
    const supportedClassifiers = ref(freezeMap(new Map<string, SupportedLocaleWithKey>()));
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
        uiLocaleSelector = createUiLocaleSelector(i18n, 'ui', uiLocalesJson, localeJsonGlobImport);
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
        supportedClassifiers.value = freezeMap(new Map(uiLocaleSelector.supportedClassifiers));
        await _selectInitialLocale();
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

    async function _selectInitialLocale() {
        const _selectedGame = selectedGame.value;
        const preferredLocales: (SavedLocale | undefined)[] = [
            ...(_selectedGame ? [savedLocales?.games?.[_selectedGame]] : []),
            savedLocales?.last,
            ...detectNavigatorLanguages().map((locale) => ({ locale })),
            { locale: gameLocaleSelector?.defaultLocale },
            { locale: DEFAULT_LOCALE },
        ];
        const _selectedLocale = chooseLocale(preferredLocales, supportedClassifiers.value);
        if (!_selectedLocale) return;

        await _selectLocale(_selectedLocale, true);
    }

    async function selectLocale(locale: string | undefined, classifier?: string) {
        busy.value = true;
        try {
            const preferredLocales: (SavedLocale | undefined)[] = [
                { locale, classifier },
                { locale: gameLocaleSelector?.defaultLocale },
                { locale: DEFAULT_LOCALE },
            ];
            const _selectedLocale = chooseLocale(preferredLocales, supportedClassifiers.value);
            if (!_selectedLocale) return;

            await _selectLocale(_selectedLocale, false);
        } finally {
            busy.value = false;
        }
    }

    async function _selectLocale(_selectedLocale: SupportedLocaleWithKey, force: boolean) {
        if (!force && selectedLocale.value.key === _selectedLocale.key) return;

        const _selectedGame = selectedGame.value;
        const { locale, classifier } = _selectedLocale;
        await uiLocaleSelector?.selectLocale(locale, classifier);
        await gameLocaleSelector?.selectLocale(locale, classifier);
        selectedLocale.value = _selectedLocale;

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
        gameLocaleSelector = createGameLocaleSelector(`game:${gameId}`, localesJson, localeJsonGlobImport);
        selectedGame.value = gameId;
        supportedClassifiers.value = new Map([
            ...gameLocaleSelector.supportedClassifiers,
            ...(uiLocaleSelector?.supportedClassifiers ?? []),
        ]);
        await _selectInitialLocale();
    }

    type TOptionsType = Exclude<Parameters<i18nType['t']>[1], string>;

    function tUI(key: string, options?: TOptionsType) {
        return computed(() => {
            // make linter happy
            (() => selectedLocale.value)();

            const str = i18n.t(key, {
                ...(options ?? {}),
                lng: uiLocaleSelector?.selectedLocale,
                ns: uiLocaleSelector?.namespace,
            });
            return str;
        });
    }

    const gameTranslations = computed(() => {
        // make linter happy
        (() => selectedLocale.value)();
        (() => selectedGame.value)();

        return gameLocaleSelector?.gameTranslations();
    });

    return {
        init,
        initGameLocales,
        selectLocale,
        busy,
        selectedLocale,
        supportedClassifiers: computed(() =>
            [...supportedClassifiers.value.values()].sort((a, b) => a.key.localeCompare(b.key))
        ),
        t: tUI,
        gameTranslation: (key: string | undefined, lower?: boolean) => {
            if (!key) return '';
            const map = gameTranslations.value;
            const val = map?.get(key);
            return (lower ? val?.lowerLabel : val?.label) ?? '';
        },
    };
}

export const getLocalization = createGlobalState(createLocalization);
