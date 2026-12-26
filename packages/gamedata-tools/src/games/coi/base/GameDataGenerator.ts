import type {
    GameDataCoiJson,
    GameDescriptionCoiJson,
    GameItemCoiJson,
    GameRecipeDictionaryCoiJson,
} from '@daxfb/shared/types/gamedata/coi.js';
import type { GameItemImagesJson } from '@daxfb/shared/types/gamedata/common.js';

import type { FileHandler } from '#tools-common/FileHandler.js';
import type { ImageStore } from '#tools-common/ImageStore.js';
import type { KeyGen } from '#tools-common/KeyGen.js';

import { createSimpleFactoryGenerator } from './FactoryGenerator.js';
import { factoryBasicFileSchema, productFileSchema, versionFileSchema } from './FileSchema.js';
import type { LocaleGenerator } from './LocaleGenerator.js';
import { createProductGenerator } from './ProductGenerator.js';

export async function loadGameDataExport(rootDir: FileHandler) {
    const productFile = await rootDir.readTypedJson('product.json', productFileSchema);
    const factoryBasicFile = await rootDir.readTypedJson('factory_basic.json', factoryBasicFileSchema);
    const versionFile = await rootDir.readTypedJson('version.json', versionFileSchema);

    return {
        product: productFile,
        version: versionFile,
        ...factoryBasicFile,
    };
}

export type GameDataExport = Awaited<ReturnType<typeof loadGameDataExport>>;

export function createGameDataGenerator(
    keyGen: KeyGen,
    imageStore: ImageStore,
    gameDataExport: GameDataExport,
    localeGenerator: LocaleGenerator
) {
    function generateDescription() {
        const gameVersion = gameDataExport.version.GameVersion;
        const description: GameDescriptionCoiJson = {
            name: 'coi',
            shortName: 'CI',
            description: 'Captain of Industry',
            url: 'https://www.captain-of-industry.com/',
            version: `${gameVersion.Version}(${gameVersion.Build}) - ${gameVersion.Update}`,
            saveVersion: 8,
            compatibleSaveVersions: [8],
            imageSize: imageStore.resolution,
        };
        return description;
    }

    function generateImages() {
        const activeImages = imageStore
            .getActiveImages()
            .map(([name, image]) => [image.key ?? name, image.offset] as const);
        activeImages.sort((a, b) => a[0].localeCompare(b[0]));
        const images: GameItemImagesJson = {
            images: Object.fromEntries(activeImages),
        };
        return images;
    }

    function generateGameData({
        description,
        images,
        items,
        recipeDictionaryArray,
    }: {
        description: GameDescriptionCoiJson;
        images: GameItemImagesJson;
        items: GameItemCoiJson[];
        recipeDictionaryArray: GameRecipeDictionaryCoiJson[];
    }) {
        const gameData: GameDataCoiJson = {
            description,
            items,
            recipes: recipeDictionaryArray,
            images: images.images,
        };
        return gameData;
    }

    async function generate() {
        const simpleFactoryGenerator = createSimpleFactoryGenerator(
            keyGen,
            imageStore,
            gameDataExport.factory_basic,
            localeGenerator
        );
        const { factoryMap, recipeDictionaryArray } = await simpleFactoryGenerator.generate();

        const productGenerator = createProductGenerator(keyGen, imageStore, gameDataExport.product, localeGenerator);
        const { productMap } = await productGenerator.generate();

        const images = generateImages();
        const description = generateDescription();
        const items = [...factoryMap.values(), ...productMap.values()];

        const gameData = generateGameData({ items, recipeDictionaryArray, images, description });
        return gameData;
    }

    return {
        generate,
    };
}
