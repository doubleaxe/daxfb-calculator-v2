import type { GameIdType } from './GameIdStore.js';

export type SupportedLocale = {
    classifier: string | undefined;
    locale: string;
};

export type SupportedLocaleWithKey = {
    key: string;
} & SupportedLocale;

export type SupportedLocales<T extends SupportedLocaleWithKey> = Map<string, T>;
export type SupportedLocalesReadonly<T extends SupportedLocaleWithKey> = ReadonlyMap<string, T>;

export type SavedLocale = Partial<SupportedLocale>;
export type SavedLocales = {
    games?: Partial<Record<GameIdType, SavedLocale>>;
    last?: SavedLocale;
};

export function classifierKey(locale: string, classifier: string | undefined) {
    return locale + (classifier ? `:${classifier}` : '');
}

export function detectNavigatorLanguages() {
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

export function toAllSupportedLocales<T extends SupportedLocaleWithKey>(
    supportedClassifiers: SupportedLocales<T>
): SupportedLocales<T> {
    return new Map(
        [...supportedClassifiers.values()]
            .map((val) => {
                const possibleLocales: [string, T][] = [[val.key, val]];
                if (val.classifier) possibleLocales.push([val.locale, val]);
                return possibleLocales;
            })
            .flat()
    );
}

export function chooseLocale<T extends SupportedLocaleWithKey>(
    preferedLocales: (SavedLocale | undefined)[],
    supportedLocales: SupportedLocales<T> | SupportedLocalesReadonly<T>
) {
    let found: T | undefined;
    for (const preferredLocale of preferedLocales) {
        const locale = preferredLocale?.locale;
        const classifier = preferredLocale?.classifier;
        if (!locale) continue;

        let parts: string[] = [];
        try {
            // remove insignificant parts if any
            const localeObj = new Intl.Locale(locale);
            parts.push(localeObj.baseName);
            if (localeObj.region && localeObj.script) {
                parts.push(`${localeObj.language}-${localeObj.region}`);
                parts.push(`${localeObj.language}-${localeObj.script}`);
            }
            if (localeObj.region || localeObj.script) {
                parts.push(localeObj.language);
            }
        } catch {
            /**/
            parts = locale.split('-').reduce<string[]>((acc, _, i, arr) => {
                acc.push(arr.slice(0, arr.length - i).join('-'));
                return acc;
            }, []);
        }
        for (const part of parts) {
            if (classifier) {
                const key = classifierKey(part, classifier);
                found = supportedLocales.get(key);
                if (found) return found;
            }

            found = supportedLocales.get(part);
            if (found) return found;
        }
    }

    return undefined;
}
