import fs from 'node:fs';
import path from 'node:path';

export type KeysJson = {
    keys?: Record<string, string>;
    lastKey?: number;
};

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
    const usedNames = new Map<string, string>();

    function encodeKey(key: number) {
        let ret = '';
        do {
            ret = CHARS[key % CHARS_LENGTH] + ret;
            key = Math.floor(key / CHARS_LENGTH);
        } while (key > 0);
        return ret;
    }

    function getNewKey(name: string, unique?: boolean): string {
        if (unique && usedNames.has(name)) {
            throw new Error(`Duplicate name ${name}`);
        }

        const existingKey = keysJson.keys![name];
        if (existingKey) {
            usedNames.set(name, existingKey);
            return existingKey;
        }

        keysJson.lastKey ??= -1;
        const newKey = encodeKey(++keysJson.lastKey);
        keysJson.keys![name] = newKey;
        usedNames.set(name, newKey);
        return newKey;
    }

    function getExistingKey(name: string) {
        const key = usedNames.get(name);
        if (!key) {
            throw new Error(`Key not found for name ${name}`);
        }
        return key;
    }

    function gelAllKeyMapping() {
        return usedNames;
    }

    function saveKeyFile() {
        fs.writeFileSync(keyStorePath, JSON.stringify(keysJson, null, '  '));
    }

    return {
        getNewKey,
        getExistingKey,
        saveKeyFile,
        gelAllKeyMapping,
    };
}
