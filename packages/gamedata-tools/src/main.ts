type GeneratorType = {
    generateGameData: () => Promise<void>;
};
async function main() {
    const gameIds = process.argv.slice(2);

    const games = {
        coi: './games/coi/base/index.js',
    } as const;

    for (const [gameId, gameImport] of Object.entries(games)) {
        if (gameIds.length && !gameIds.some((_gameId) => gameId === _gameId)) {
            throw new Error(`Game id not found: ${gameId}`);
        }
        const generator = (await import(gameImport)) as GeneratorType;
        if (!generator || typeof generator.generateGameData !== 'function') {
            throw new Error(`Generator is invalid: ${gameId}`);
        }

        console.log(`[${gameId}] Starting...`);
        await generator.generateGameData();
        console.log(`[${gameId}] Completed.`);
    }
}

main().catch((err) => {
    console.error(err instanceof Error ? err.stack : err);
    process.exit(1);
});
