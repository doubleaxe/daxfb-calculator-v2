import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type z from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const __src = path.resolve(__dirname, '..');
export const __packages = path.resolve(__src, '..', '..');
export const __root = path.resolve(__packages, '..');
export const __gamedata = path.join(__packages, 'gamedata-generated', 'src', 'gamedata');

export function createFileHandler(...rootDirs: string[]) {
    function normalize(paths: string[]) {
        return paths.map((p) => path.normalize(p.replaceAll(/\\\//g, path.sep)));
    }
    const rootDir = path.resolve(...normalize(rootDirs));

    function resolve(...paths: string[]) {
        return path.resolve(rootDir, ...normalize(paths));
    }

    async function readFile(filePath: string): Promise<Buffer> {
        return await fs.readFile(resolve(filePath));
    }

    async function writeFile(filePath: string, buffer: Buffer): Promise<void> {
        filePath = resolve(filePath);
        await fs.mkdir(path.dirname(filePath), { recursive: true });
        await fs.writeFile(filePath, buffer);
    }

    async function readJson(filePath: string): Promise<unknown> {
        const buffer = await readFile(filePath);
        return JSON.parse(buffer.toString('utf8')) as unknown;
    }

    async function readTypedJson<T extends z.ZodType>(filePath: string, schema: T): Promise<z.infer<T>> {
        const data = await readJson(filePath);
        return schema.parse(data);
    }

    async function writeJson(filePath: string, data: unknown): Promise<void> {
        const json = JSON.stringify(data, null, 2);
        await writeFile(filePath, Buffer.from(json, 'utf8'));
    }

    return {
        resolve,
        readFile,
        writeFile,
        readJson,
        readTypedJson,
        writeJson,
    };
}

export type FileHandler = ReturnType<typeof createFileHandler>;
