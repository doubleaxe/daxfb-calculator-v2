import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

import vue from '@vitejs/plugin-vue';
import { visualizer } from 'rollup-plugin-visualizer';
import type { Plugin } from 'vite';
import { defineConfig } from 'vite';

import pkg from './package.json' with { type: 'json' };

const __dirname = path.dirname(fileURLToPath(import.meta.url));

process.env['VITE_VERSION'] = pkg.version;
process.env['VITE_BUILD_TIME'] = new Date().toISOString();

function minifyJsonAssets(): Plugin {
    return {
        name: 'minify-json-assets',
        generateBundle(_, bundle) {
            for (const asset of Object.values(bundle)) {
                if (asset.type !== 'asset' || !asset.fileName.endsWith('.json')) {
                    continue;
                }
                const json = asset.source.toString();
                asset.source = JSON.stringify(JSON.parse(json));
            }
        },
    };
}

// node --inspect-brk node_modules/vite/bin/vite.js
// https://vitejs.dev/config/
export default defineConfig({
    base: './',
    server: {
        port: process.env['PORT'] ? Number(process.env['PORT']) : 5173,
    },
    plugins: [vue()],
    esbuild: { legalComments: 'none' },
    build: {
        emptyOutDir: true,
        rollupOptions: {
            plugins: [
                visualizer({
                    filename: path.join(__dirname, './dist/stats.html'),
                }),
                minifyJsonAssets(),
            ],
            output: {
                chunkFileNames: (chunkInfo) => {
                    const name = chunkInfo.facadeModuleId ?? '';
                    let match = /gamedata-generated[\\/]src[\\/]gamedata[\\/]games[\\/](.+)\.json.*$/i.exec(name);
                    let matchedName = match?.[1];
                    if (matchedName) {
                        return `games/${matchedName.replaceAll('\\', '/')}-[hash].js`;
                    }

                    match = /calculator-ui-shared[\\/]src[\\/]locales[\\/](.+)\.json.*$/i.exec(name);
                    matchedName = match?.[1];
                    if (matchedName) {
                        return `locales/${matchedName.replaceAll('\\', '/')}-[hash].js`;
                    }

                    return 'assets/[name]-[hash].js';
                },
                assetFileNames: (assetInfo) => {
                    let matchedName = assetInfo.originalFileNames
                        .map((name) => {
                            const match = /gamedata-generated[\\/]src[\\/]gamedata[\\/]games[\\/](.+)\.[^.]+$/i.exec(
                                name
                            );
                            return match?.[1];
                        })
                        .find((a) => a);
                    if (matchedName) {
                        return `games/${matchedName.replaceAll('\\', '/')}-[hash][extname]`;
                    }

                    matchedName = assetInfo.originalFileNames
                        .map((name) => {
                            const match = /calculator-ui-shared[\\/]src[\\/]locales[\\/](.+)\.[^.]+$/i.exec(name);
                            return match?.[1];
                        })
                        .find((a) => a);
                    if (matchedName) {
                        return `locales/${matchedName.replaceAll('\\', '/')}-[hash][extname]`;
                    }

                    return 'assets/[name]-[hash][extname]';
                },
            },
        },
    },
});
