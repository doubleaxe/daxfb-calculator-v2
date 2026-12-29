export type LocalesJson = {
    default: string;
    locales: {
        classifier?: string;
        file: string;
        locale: string;
    }[];
};

export type LocaleProvider = () => Promise<string>;
export type LocaleJsonGlobImport = Record<string, LocaleProvider>;
