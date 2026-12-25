import type { GameItemCoiJson } from '@daxfb/shared/types/gamedata/coi.js';

import type { ImageStore } from '#tools-common/ImageStore.js';
import { CommonKeyType, type KeyGen } from '#tools-common/KeyGen.js';

import type { LocaleMap } from './LocaleGenerator.js';
import type { ProductExport } from './schema.js';
import { InternalProducts, makeProductId } from './utils.js';

// should be executed after building factories
export function createProductGenerator(
    keyGen: KeyGen,
    imageStore: ImageStore,
    productExportArray: ProductExport[],
    localeMap: LocaleMap
) {
    async function generateProducts(productMap: Map<string, GameItemCoiJson>) {
        const usedProductsMap = keyGen.getUsedNamesByType(CommonKeyType.product);
        const productExportMap = new Map(productExportArray.map((p) => [makeProductId(p.Id), p]));
        const internalProducts = new Set<string>(Object.values(InternalProducts));

        const usedProducts = [...usedProductsMap.entries()];
        usedProducts.sort((a, b) => a[0].localeCompare(b[0]));

        for (const [name, key] of usedProducts) {
            if (internalProducts.has(name)) continue;
            const productExport = productExportMap.get(name);
            if (!productExport) {
                throw new Error(`Unknown product: ${name}`);
            }

            const image = await imageStore.getImageProps(productExport.Id);
            imageStore.setImageKey(productExport.Id, key);

            // check key
            keyGen.checkUniqueName(name);
            keyGen.addRawName(name, productExport.Id);
            localeMap.set(key, {
                localeKey: productExport.Name.Id,
                fallbackName: productExport.Name.Text,
            });
            const product: GameItemCoiJson = {
                key,
                name,
                color: image.dominantColor,
            };
            productMap.set(name, product);
        }
    }

    async function generateCustomProducts(productMap: Map<string, GameItemCoiJson>) {
        const products: Pick<GameItemCoiJson, 'name'>[] = [
            {
                name: InternalProducts.Research,
            },
            {
                name: InternalProducts.Worker,
            },
        ];

        for (const p of products) {
            const name = p.name;
            const key = keyGen.getUniqueKey(name);
            const image = await imageStore.getImageProps(name);
            imageStore.setImageKey(name, key);
            const product: GameItemCoiJson = {
                key,
                name,
                color: image.dominantColor,
            };
            productMap.set(name, product);
        }
    }

    async function generate() {
        const productMap = new Map<string, GameItemCoiJson>();
        await generateProducts(productMap);
        await generateCustomProducts(productMap);
        return {
            productMap,
        };
    }

    return {
        generate,
    };
}
