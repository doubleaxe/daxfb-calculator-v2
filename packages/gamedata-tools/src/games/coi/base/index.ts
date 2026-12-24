import { __gamedata, __root, __src, createFileHandler } from '#tools-common/FileHandler.js';
import { createImageSourceDir, createImageStore } from '#tools-common/ImageStore.js';
import { createKeyGen } from '#tools-common/KeyGen.js';

import { createGameDataGenerator, loadGameDataExport } from './GameDataGenerator.js';

export async function generateGameData() {
    const sourceDir = createFileHandler(__root, '../daxfb-calculator-game-data-export/coi/base');
    const tagretDir = createFileHandler(__gamedata, 'games/coi/base');
    const projectDir = createFileHandler(__src, 'games/coi/base');

    const imageStore = createImageStore();
    await imageStore.addImageSource(createImageSourceDir(sourceDir.resolve(), true));
    await imageStore.addImageSource(createImageSourceDir(projectDir.resolve('images')));

    const keyGen = createKeyGen(tagretDir.resolve());

    const gameDataExport = await loadGameDataExport(sourceDir);
    const gameDataGenerator = createGameDataGenerator(keyGen, imageStore, gameDataExport);
    const gameData = await gameDataGenerator.generate();

    keyGen.saveKeyFile();
    await tagretDir.writeJson('game.json', gameData);

    const { imageLight, imageDark } = await imageStore.composeImageAtlas();
    await tagretDir.writeFile('image-light.png', imageLight);
    await tagretDir.writeFile('image-dark.png', imageDark);
}
