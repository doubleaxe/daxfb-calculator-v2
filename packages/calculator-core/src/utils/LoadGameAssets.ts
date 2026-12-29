import type { GameDataBaseJson, GameItemImagesJson } from '@daxfb/shared/types/gamedata/common.js';
import type { LocalesJson } from '@daxfb/shared/types/locales.js';
import { getCurrentGameId } from '@daxfb/ui-shared/stores/GameIdStore.js';
import { getLocalization } from '@daxfb/ui-shared/stores/LocalizationStore.js';

type GameAssetsImport = {
    gameJsonImport: Promise<unknown>;
    imageJsonImport: Promise<unknown>;
    localesJsonGlobImport: unknown;
    localesJsonImport: Promise<unknown>;
};
export async function loadGameAssets<T extends GameDataBaseJson = GameDataBaseJson>(assets: GameAssetsImport) {
    const gameJsonImport = Promise.resolve(assets.gameJsonImport).then((i: unknown) => (i as { default: T }).default);
    const imageJsonImport = Promise.resolve(assets.imageJsonImport).then(
        (i: unknown) => (i as { default: GameItemImagesJson }).default
    );
    const localesJsonImport = Promise.resolve(assets.localesJsonImport).then(
        (i: unknown) => (i as { default: LocalesJson }).default
    );
    const localesJsonGlobImport = Promise.resolve(assets.localesJsonGlobImport).then(
        (i: unknown) => i as Record<string, () => Promise<string>>
    );

    const [gameJson, imageJson, localesJson, localesJsonGlob] = await Promise.all([
        gameJsonImport,
        imageJsonImport,
        localesJsonImport,
        localesJsonGlobImport,
    ]);

    gameJson.images = imageJson.images;

    const { initGameLocales } = getLocalization();
    await initGameLocales(getCurrentGameId(), localesJson, localesJsonGlob);

    return {
        gameJson,
    };
}
