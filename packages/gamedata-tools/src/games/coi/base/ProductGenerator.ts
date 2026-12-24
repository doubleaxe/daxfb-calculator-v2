import type { GameItemCoiJson } from '@daxfb/shared/types/gamedata/coi.js';

import type { ImageStore } from '#tools-common/ImageStore.js';
import { CommonKeyType, type KeyGen } from '#tools-common/KeyGen.js';

import type { ProductExport } from './schema.js';
import { InternalProducts, makeProductId } from './utils.js';

// should be executed after building factories
export function createProductGenerator(keyGen: KeyGen, imageStore: ImageStore, productExportArray: ProductExport[]) {
    async function generateProducts(productMap: Map<string, GameItemCoiJson>) {
        const usedProducts = keyGen.getUsedNamesByType(CommonKeyType.product);
        const productExportMap = new Map(productExportArray.map((p) => [makeProductId(p.Id), p]));
        const internalProducts = new Set<string>(Object.values(InternalProducts));

        for (const [name, key] of usedProducts.entries()) {
            if (internalProducts.has(name)) continue;
            const productExport = productExportMap.get(name);
            if (!productExport) {
                throw new Error(`Unknown product: ${name}`);
            }

            const image = await imageStore.getImageProps(productExport.Id);
            // check key
            keyGen.checkUniqueName(name);
            const product: GameItemCoiJson = {
                key,
                name,
                image: image.offset,
                color: image.dominantColor,
            };
            productMap.set(name, product);
        }
    }

    async function generateCustomProducts(productMap: Map<string, GameItemCoiJson>) {
        const products: Pick<GameItemCoiJson, 'name'>[] = [
            {
                name: InternalProducts.Worker,
            },
            {
                name: InternalProducts.Research,
            },
        ];

        for (const p of products) {
            const name = p.name;
            const image = await imageStore.getImageProps(name);
            const product: GameItemCoiJson = {
                key: keyGen.getUniqueKey(name),
                name,
                image: image.offset,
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
