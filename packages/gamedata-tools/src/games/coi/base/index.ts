import type { GameItemImagesJson } from '@daxfb/shared/types/gamedata/common.js';

import { __gamedata, __root, __src, createFileHandler } from '#tools-common/FileHandler.js';
import { createImageSourceDir, createImageStore } from '#tools-common/ImageStore.js';
import { createKeyGen } from '#tools-common/KeyGen.js';

import { createGameDataGenerator, loadGameDataExport } from './GameDataGenerator.js';
import { createLocaleGenerator } from './LocaleGenerator.js';

export async function generateGameData() {
    const localeDir = createFileHandler(__root, '../daxfb-calculator-game-data-export/coi/locale');
    const sourceDir = createFileHandler(__root, '../daxfb-calculator-game-data-export/coi/base');
    const tagretDir = createFileHandler(__gamedata, 'games/coi/base');
    const projectDir = createFileHandler(__src, 'games/coi/base');

    const imageStore = createImageStore();
    await imageStore.addImageSource(createImageSourceDir(sourceDir.resolve(), true));
    await imageStore.addImageSource(createImageSourceDir(projectDir.resolve('images')));

    const keyGen = createKeyGen(tagretDir.resolve());
    const localeGenerator = createLocaleGenerator(localeDir);

    const gameDataExport = await loadGameDataExport(sourceDir);
    const gameDataGenerator = createGameDataGenerator(keyGen, imageStore, gameDataExport, localeGenerator.localeMap);
    const gameData = await gameDataGenerator.generate();

    const { locales } = await localeGenerator.generate();

    keyGen.saveKeyFile();

    // save images to separate file for better git diffs
    const images: GameItemImagesJson = { images: gameData.images! };
    gameData.images = undefined;
    await tagretDir.writeJson('coi-game.json', gameData);
    await tagretDir.writeJson('coi-image.json', images);
    for (const [localeName, locale] of Object.entries(locales)) {
        await tagretDir.writeJson(`locales/coi-${localeName}.json`, locale);
    }

    const { imageLight, imageDark } = await imageStore.composeImageAtlas();
    await tagretDir.writeFile('coi-image-light.png', imageLight);
    await tagretDir.writeFile('coi-image-dark.png', imageDark);
}
