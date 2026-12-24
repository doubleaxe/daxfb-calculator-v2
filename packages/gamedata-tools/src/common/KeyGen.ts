import fs from 'node:fs';
import path from 'node:path';

export type KeysJson = {
    keys?: Record<string, string>;
    lastKey?: number;
};

export const CommonKeyType = {
    factory: 'factory',
    product: 'product',
    recipe: 'recipe',
} as const;

// eslint-disable-next-line @typescript-eslint/no-misused-spread
const CHARS = [...'0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const CHARS_LENGTH = CHARS.length;

export function createKeyGen(sourceDir: string, isRebuildKeys?: boolean) {
    const keyStorePath = path.join(sourceDir, 'keys.json');
    function loadKeyFile(): KeysJson {
        if (isRebuildKeys) return {};

        try {
            return JSON.parse(fs.readFileSync(keyStorePath, 'utf8')) as KeysJson;
        } catch (err) {
            if ((err as NodeJS.ErrnoException).code === 'ENOENT') return {};
            throw err;
        }
    }

    const keysJson: KeysJson = loadKeyFile();
    keysJson.keys ??= {};
    const uniqueNames = new Set<string>();
    const usedNamesByType = new Map<string, Map<string, string>>();
    const emptyMap = new Map<string, string>();
    const reverseKeys = new Map<string, string>(Object.entries(keysJson.keys).map(([k, v]) => [v, k]));

    function encodeKey(key: number) {
        let ret = '';
        do {
            ret = CHARS[key % CHARS_LENGTH] + ret;
            key = Math.floor(key / CHARS_LENGTH);
        } while (key > 0);
        return ret;
    }

    function checkUniqueName(name: string) {
        if (uniqueNames.has(name)) {
            throw new Error(`Duplicate name ${name}`);
        }
        uniqueNames.add(name);
    }

    function getKey(name: string, type?: string): string {
        let key = keysJson.keys![name];
        if (!key) {
            keysJson.lastKey ??= -1;
            const newKey = encodeKey(++keysJson.lastKey);
            keysJson.keys![name] = newKey;
            reverseKeys.set(newKey, name);
            key = newKey;
        }

        if (type) {
            let usedNames = usedNamesByType.get(type);
            if (!usedNames) {
                usedNames = new Map<string, string>();
                usedNamesByType.set(type, usedNames);
            }
            usedNames.set(name, key);
        }

        return key;
    }

    function getUniqueKey(name: string, type?: string): string {
        checkUniqueName(name);
        return getKey(name, type);
    }

    function getExistingKey(name: string, type?: string): string {
        let exists = false;
        if (type) {
            exists = !!usedNamesByType.get(type)?.has(name);
        } else {
            exists = !!keysJson.keys?.[name];
        }
        if (!exists) {
            throw new Error(`Key doesn't exists for name ${name}`);
        }
        return getKey(name, type);
    }

    function getNameForKey(key: string) {
        return reverseKeys.get(key);
    }

    function saveKeyFile() {
        fs.mkdirSync(path.dirname(keyStorePath), { recursive: true });
        fs.writeFileSync(keyStorePath, JSON.stringify(keysJson, null, '  '));
    }

    function getUsedNamesByType(type: string) {
        return usedNamesByType.get(type) ?? emptyMap;
    }

    return {
        checkUniqueName,
        getKey,
        getUniqueKey,
        getExistingKey,
        getNameForKey,
        saveKeyFile,
        getUsedNamesByType,
    };
}

export type KeyGen = ReturnType<typeof createKeyGen>;
