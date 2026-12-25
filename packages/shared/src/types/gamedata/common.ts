/**
 * JSON serialized
 */
export const GameRecipeIOFlagsBase = {
    None: 0,
    HasProbability: 1,
    HiddenInUi: 4,
    Integer: 8,
} as const;

export type GameItemRefBaseJson = {
    count: number;
    key: string;
    name: string;
};

export type GameRecipeIOBaseJson<REF extends GameItemRefBaseJson = GameItemRefBaseJson> = {
    // common flags used in global code
    // see GameRecipeIOFlags
    flags?: number;
} & REF;

export type GameRecipeBaseJson<IO extends GameRecipeIOBaseJson = GameRecipeIOBaseJson> = {
    // ordered in natural order
    input?: IO[];
    key: string;
    // ordered in natural order
    output?: IO[];
    time: number;
};

export type GameRecipeDictionaryBaseJson<REC extends GameRecipeBaseJson = GameRecipeBaseJson> = {
    key: string;
    name: string;
    // ordered in natural order
    recipes: REC[];
};

export type GameRecipeDictionaryReferenceBaseJson = {
    key: string;
};

export const GameItemFlagsBase = {
    None: 0,
    AbstractTypePlaceholderItem: 1,
} as const;
export const GameItemTypeBase = {
    Unknown: 0,
} as const;
export type GameItemBaseJson<
    ITM extends GameItemRefBaseJson = GameItemRefBaseJson,
    DIC extends GameRecipeDictionaryReferenceBaseJson = GameRecipeDictionaryReferenceBaseJson,
> = {
    color?: string[];
    cost?: ITM[];
    flags?: number;
    image?: GameItemImageJson;
    key: string;
    name: string;
    nextTier?: string;
    prevTier?: string;
    recipe?: DIC;
    tier?: number;
    type?: number;
};

export type GameDescriptionBaseJson = {
    compatibleSaveVersions: number[];
    description: string;
    imageSize: number;
    name: string;
    saveVersion: number;
    shortName: string;
    url?: string;
    version: string;
};

export type GameItemImageJson = [number, number];

// this is for vite optimizer to calm itself and not export every key of every image
export type GameItemImagesJson = { images: Record<string, GameItemImageJson> };

export type GameItemLocaleJson = [string, string][];

// this is for vite optimizer to calm itself and not export every key of every locale
export type GameItemLocalesJson = { locales: Record<string, GameItemLocaleJson> };

export type GameDataBaseJson<
    D extends GameDescriptionBaseJson = GameDescriptionBaseJson,
    I extends GameItemBaseJson = GameItemBaseJson,
    R extends GameRecipeDictionaryBaseJson = GameRecipeDictionaryBaseJson,
> = {
    description: D;
    images?: GameItemImagesJson['images'];
    items: I[];
    locale?: GameItemLocaleJson;
    recipes: R[];
};
