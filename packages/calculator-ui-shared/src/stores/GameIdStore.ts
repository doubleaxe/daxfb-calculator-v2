import type { Values } from '@daxfb/shared/types/UtilityTypes.js';

export const GameIdParam = 'gameId';
export const GameSavedParam = 'gameSaved';
export const GameIds = {
    COI: 'coi',
} as const;

export type GameIdType = Values<typeof GameIds>;

function createCurrentGameIdStore() {
    let gameId: GameIdType | undefined;
    return {
        get: () => {
            if (!gameId) {
                throw new Error('gameId is not provided');
            }
            return gameId;
        },
        set: (_gameId: GameIdType | undefined) => {
            gameId = _gameId;
        },
    };
}
const currentGameIdStore = createCurrentGameIdStore();

export function getCurrentGameId() {
    return currentGameIdStore.get();
}

export function setCurrentGameId(_gameId: GameIdType | undefined) {
    return currentGameIdStore.set(_gameId);
}
