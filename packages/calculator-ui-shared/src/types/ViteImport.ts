// [commonjs--resolver] No known conditions for "./types/import-meta.js" specifier in "vite" package
// import 'vite/types/import-meta.js';
/// <reference types="vite/client" />

export type MyImportMetaEnv = {
    readonly DEV?: boolean;
    readonly VITE_BUILD_TIME?: string;
    readonly VITE_VERSION?: string;
};

export type MyImportMeta = {
    readonly env?: MyImportMetaEnv;
    glob?: (
        glob: string | string[],
        options?: {
            base?: string;
            import?: string;
            query?: Record<string, boolean | number | string> | string;
        }
    ) => Promise<Record<string, () => Promise<unknown>>>;
};

export {};
