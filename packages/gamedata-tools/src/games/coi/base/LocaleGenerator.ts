import fs from 'node:fs/promises';

import type { GameItemLocaleJson } from '@daxfb/shared/types/gamedata/coi.js';
import { z } from 'zod';

import type { FileHandler } from '#tools-common/FileHandler.js';

type LocaleMap = Map<string, { fallbackName: string; localeKey: string }>;


const localeFileSchema = z.array(z.array(z.string()).min(2));

const baseLocales: Record<string, string> = {
    en_GB: 'en',
};

export function createLocaleGenerator(localeDir: FileHandler) {
    const localeMap: LocaleMap = new Map();
    const translationCache = new Map<string, Map<string, string>>();
    let localeNamesPromise: Promise<string[]> | undefined;

    function getLocaleNames() {
        localeNamesPromise ??= fs.readdir(localeDir.resolve()).then((files) =>
            files
                .filter((file) => file.endsWith('.json'))
                .map((file) => file.slice(0, -'.json'.length))
                .sort((a, b) => a.localeCompare(b))
        );
        return localeNamesPromise;
    }

    async function loadOwnTranslations(localeName: string) {
        const entries = await localeDir.readTypedJson(`${localeName}.json`, localeFileSchema);
        const translations = new Map<string, string>();
        for (const entry of entries) {
            translations.set(entry[0]!, entry[1]!);
        }
        return translations;
    }

    async function loadTranslations(localeName: string): Promise<Map<string, string>> {
        const cached = translationCache.get(localeName);
        if (cached) {
            return cached;
        }

        const translations = new Map<string, string>();
        const baseLocale = baseLocales[localeName];
        if (baseLocale) {
            const baseTranslations = await loadTranslations(baseLocale);
            for (const [id, text] of baseTranslations) {
                translations.set(id, text);
            }
        }
        const ownTranslations = await loadOwnTranslations(localeName);
        for (const [id, text] of ownTranslations) {
            translations.set(id, text);
        }

        translationCache.set(localeName, translations);
        return translations;
    }

    function addLocalizedString(id: string, localeKey: string, fallbackName: string) {
        localeMap.set(id, { localeKey, fallbackName });
    }

    function constructLocale(
        localeName: string,
        itemLocaleMap: LocaleMap,
        translations: Map<string, string>,
        missingLocaleKeys: Set<string>,
        fallbackLocaleKeys: Map<string, string>,
        fallbackTranslations?: Map<string, string>
    ): GameItemLocaleJson {
        const entries: GameItemLocaleJson = [];
        for (const [key, { localeKey, fallbackName }] of itemLocaleMap) {
            let text = translations.get(localeKey);
            if (text === undefined) {
                text = fallbackTranslations?.get(localeKey);
                if (text === undefined) {
                    if (!fallbackName) {
                        missingLocaleKeys.add(localeKey);
                        continue;
                    }
                    fallbackLocaleKeys.set(localeKey, fallbackName);
                    text = fallbackName;
                } else {
                    console.warn(`[${localeName}] Localized string '${localeKey}' not found, substituted from 'en'`);
                }
            }
            entries.push([key, text]);
        }
        entries.sort((a, b) => a[1].localeCompare(b[1]));
        return entries;
    }

    async function generate() {
        const localeNames = await getLocaleNames();
        const englishTranslations = localeNames.includes('en') ? await loadTranslations('en') : undefined;
        const missingLocaleKeys = new Set<string>();
        const fallbackLocaleKeys = new Map<string, string>();
        const locales: Record<string, GameItemLocaleJson> = {};
        for (const localeName of localeNames) {
            const translations = await loadTranslations(localeName);
            locales[localeName] = constructLocale(
                localeName,
                localeMap,
                translations,
                missingLocaleKeys,
                fallbackLocaleKeys,
                localeName === 'en' ? undefined : englishTranslations
            );
        }
        const availableLocaleKeys = new Set<string>();
        for (const translations of translationCache.values()) {
            for (const localeKey of translations.keys()) {
                availableLocaleKeys.add(localeKey);
            }
        }
        for (const localeKey of missingLocaleKeys) {
            if (!availableLocaleKeys.has(localeKey)) {
                console.warn(`Localized string '${localeKey}' not found in any locale`);
            }
        }
        for (const [localeKey, fallbackName] of fallbackLocaleKeys) {
            console.warn(
                `Localized string '${localeKey}' not found in any locale, using fallback name '${fallbackName}'`
            );
        }
        return { locales };
    }

    return {
        addLocalizedString,
        generate,
    };
}

export type LocaleGenerator = ReturnType<typeof createLocaleGenerator>;
