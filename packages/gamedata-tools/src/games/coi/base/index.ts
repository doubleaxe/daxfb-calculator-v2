import type { GameItemImagesJson } from '@daxfb/shared/types/gamedata/common.js';
import type { LocalesJson } from '@daxfb/shared/types/locales.js';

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
    const gameDataGenerator = createGameDataGenerator(keyGen, imageStore, gameDataExport, localeGenerator);
    const gameData = await gameDataGenerator.generate();

    const { locales } = await localeGenerator.generate();

    keyGen.saveKeyFile();

    // save images to separate file for better git diffs
    const images: GameItemImagesJson = { images: gameData.images! };
    gameData.images = undefined;
    await tagretDir.writeJson('game.json', gameData);
    await tagretDir.writeJson('image.json', images);
    const localeFiles: LocalesJson['locales'] = [];
    for (const [localeName, locale] of Object.entries(locales)) {
        const _localeName = localeName.replaceAll('_', '-');
        const fileName = `${localeName}.json`;
        localeFiles.push({
            file: fileName,
            locale: Intl.getCanonicalLocales(_localeName)[0] ?? _localeName,
        });
        await tagretDir.writeJson(`locales/${fileName}`, locale);
    }
    localeFiles.sort((a, b) => a.locale.localeCompare(b.locale));
    const localesJson: LocalesJson = { locales: localeFiles, default: 'en' };
    await tagretDir.writeJson('locales.json', localesJson);

    const { imageLight, imageDark } = await imageStore.composeImageAtlas();
    await tagretDir.writeFile('image-light.png', imageLight);
    await tagretDir.writeFile('image-dark.png', imageDark);
}
