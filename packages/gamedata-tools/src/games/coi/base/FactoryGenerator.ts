import type {
    GameItemCoiJson,
    GameItemRefCoiJson,
    GameRecipeCoiJson,
    GameRecipeDictionaryCoiJson,
    GameRecipeIOCoiJson,
} from '@daxfb/shared/types/gamedata/coi.js';
import { GameRecipeIOFlagsCoi } from '@daxfb/shared/types/gamedata/coi.js';

import type { ImageStore } from '#tools-common/ImageStore.js';
import { CommonKeyType, type KeyGen } from '#tools-common/KeyGen.js';

import { getBackwardCompatibleRecipeId } from './Compatibility.js';
import type { LocaleMap } from './LocaleGenerator.js';
import type { FactoryBasicExport, QuantityExport, RecipeExport } from './schema.js';
import { InternalProducts, makeProductId } from './utils.js';

export function createSimpleFactoryGenerator(
    keyGen: KeyGen,
    imageStore: ImageStore,
    factoryExportArray: FactoryBasicExport[],
    localeMap: LocaleMap
) {
    type AdditionalResources = {
        Computing?: number;
        Electricity?: number;
        IsInput: boolean;
        MaintenanceCost?: QuantityExport;
        Research?: number;
        Unity?: number;
        Workers?: number;
    };
    const CommonIoId = {
        Computing: 'Computing',
        Electricity: 'Electricity',
        MaintenanceT1: 'MaintenanceT1',
        MaintenanceT2: 'MaintenanceT2',
        MaintenanceT3: 'MaintenanceT3',
        Unity: 'Upoints',
        ...InternalProducts,
    } as const;
    const commonIo = new Set<string>(Object.values(CommonIoId));

    function makeItem(name: string, quantity: number) {
        const key = keyGen.getKey(name, CommonKeyType.product);
        const io: GameItemRefCoiJson = {
            key,
            name,
            count: quantity,
        };
        return io;
    }

    function mapIo(ioExportArray: QuantityExport[], resources: AdditionalResources) {
        const exisingItems = new Set<string>();
        const makeIo = (name: string, quantity: number) => {
            const item = makeItem(name, quantity);
            const io: GameRecipeIOCoiJson = {
                ...item,
            };
            return io;
        };
        const ioArray = ioExportArray.map((ioExport) => {
            const name = makeProductId(ioExport.Id);
            exisingItems.add(name);
            const io = makeIo(name, ioExport.Quantity);
            return io;
        });

        if (resources.Workers) {
            ioArray.push(makeIo(CommonIoId.Worker, resources.Workers));
        }
        if (
            resources.MaintenanceCost &&
            resources.MaintenanceCost.Id !== '__PHANTOM__VIRTUAL__' &&
            resources.MaintenanceCost.Quantity
        ) {
            //wiki says idle buildings consume 30% of maintenance.
            //it is too hard to solve, so we just assume maintenance is scaled with building count
            const name = makeProductId(resources.MaintenanceCost.Id);
            if (!exisingItems.has(name)) {
                ioArray.push(makeIo(name, resources.MaintenanceCost.Quantity));
            }
        }
        if (resources.Electricity && !exisingItems.has(CommonIoId.Electricity)) {
            ioArray.push(makeIo(CommonIoId.Electricity, resources.Electricity));
        }
        if (resources.Computing && !exisingItems.has(CommonIoId.Computing)) {
            ioArray.push(makeIo(CommonIoId.Computing, resources.Computing));
        }
        if (resources.Unity && !exisingItems.has(CommonIoId.Unity)) {
            ioArray.push(makeIo(CommonIoId.Unity, resources.Unity));
        }
        if (resources.Research && !exisingItems.has(CommonIoId.Research))
            ioArray.push(makeIo(CommonIoId.Research, resources.Research));

        if (!ioArray.length) {
            return undefined;
        }
        let hasCustomIo = false;
        let hasCommonIo = false;
        for (const io of ioArray) {
            const isCommonIo = commonIo.has(io.name);
            let flags: number = GameRecipeIOFlagsCoi.None;
            if (isCommonIo && resources.IsInput) {
                flags |= GameRecipeIOFlagsCoi.HiddenInUi;
            }
            if (isCommonIo && io.name === CommonIoId.Worker) {
                //just for not showing 3.5 workers when building count is not integer
                //workers don't scale with partial (idle) building count
                flags |= GameRecipeIOFlagsCoi.Integer;
            }
            if (flags) {
                io.flags = flags;
            }
            if (isCommonIo) {
                hasCommonIo = true;
            } else {
                hasCustomIo = true;
            }
        }
        return {
            ioArray,
            hasCustomIo,
            hasCommonIo,
        };
    }

    function mapRecipe(factoryExport: FactoryBasicExport, recipeExport: RecipeExport): GameRecipeCoiJson[] {
        const input = mapIo(recipeExport.Inputs, {
            Workers: factoryExport.Workers,
            MaintenanceCost: factoryExport.MaintenanceCost,
            Electricity: factoryExport.ElectricityConsumed * recipeExport.PowerMultiplier,
            Computing: factoryExport.ComputingConsumed,
            IsInput: true,
        });
        const output = mapIo(recipeExport.Outputs, {
            Electricity: factoryExport.ElectricityGenerated,
            Computing: factoryExport.ComputingGenerated,
            IsInput: false,
        });

        // remove insignificant factories
        // see Flywheel
        if (!input?.hasCustomIo && !output?.ioArray?.length) {
            return [];
        }

        let name = getBackwardCompatibleRecipeId(factoryExport.Id, recipeExport.Id);
        if (!name || name === 'RecipeForUiData') {
            name = factoryExport.Id;
        }
        const _recipe: GameRecipeCoiJson = {
            key: keyGen.getKey(name, CommonKeyType.recipe),
            input: input?.ioArray,
            output: output?.ioArray,
            time: recipeExport.Duration,
        };
        return [_recipe];
    }

    function mapCost(cost: QuantityExport): GameItemRefCoiJson {
        return makeItem(makeProductId(cost.Id), cost.Quantity);
    }

    async function generateFactories() {
        const recipeDictionaryArray: GameRecipeDictionaryCoiJson[] = [];
        const factoryMap = new Map<string, GameItemCoiJson>();

        for (const factoryExport of factoryExportArray) {
            const name = factoryExport.Id;
            const key = keyGen.getUniqueKey(name, CommonKeyType.factory);
            localeMap.set(key, {
                localeKey: factoryExport.Name.Id,
                fallbackName: factoryExport.Name.Text,
            });

            const recipes = (
                factoryExport.Recipes?.length
                    ? factoryExport.Recipes
                    : ([
                          {
                              Id: name,
                              Name: {
                                  Id: 'EmptyString',
                                  Text: '',
                              },
                              DurationTicks: 200,
                              Duration: 20,
                              Inputs: [],
                              Outputs: [],
                              PowerMultiplier: 1,
                          },
                      ] satisfies RecipeExport[])
            )
                .map((recipeExport) => mapRecipe(factoryExport, recipeExport))
                .flat();
            if (!recipes.length) {
                console.log(`No recipes for factory: ${name}`);
                continue;
            }

            const duplicateRecipeNames = [
                ...new Set(
                    recipes.map((r) => r.key).filter((k, index) => recipes.findIndex((r0) => r0.key === k) !== index)
                ),
            ].map((k) => keyGen.getNameForKey(k));
            if (duplicateRecipeNames.length) {
                throw new Error(`Duplicate recipe ids for: ${name}, [${duplicateRecipeNames.join(',')}]`);
            }

            const recipeDictionary: GameRecipeDictionaryCoiJson = {
                key,
                name,
                recipes,
            };
            recipeDictionaryArray.push(recipeDictionary);

            const cost = factoryExport.ConstructionCost.map(mapCost);
            const image = await imageStore.getImageProps(factoryExport.Id);
            imageStore.setImageKey(factoryExport.Id, key);
            const factory: GameItemCoiJson = {
                key,
                name,
                cost,
                recipe: { key },
                color: image.dominantColor,
            };
            factoryMap.set(name, factory);
        }

        return {
            factoryMap,
            recipeDictionaryArray,
        };
    }

    function generateTiers(factoryMap: Map<string, GameItemCoiJson>) {
        const brokenTiers: Record<string, { nextTier?: false | string; prevTier?: false | string }> = {
            MaintenanceDepotT1: { nextTier: 'MaintenanceDepotT2' },
            MaintenanceDepotT2: { nextTier: 'MaintenanceDepotT3', prevTier: 'MaintenanceDepotT1' },
            MaintenanceDepotT3: { prevTier: 'MaintenanceDepotT2' },
        };
        for (const factoryExport of factoryExportArray) {
            const name = factoryExport.Id;
            let nextTier = factoryExport.NextTier;
            let prevTier = factoryExport.PrevTier;
            const brokenTier = brokenTiers[name];
            if (brokenTier) {
                if (brokenTier.nextTier === false) nextTier = null;
                else if (brokenTier.nextTier) nextTier = brokenTier.nextTier;
                if (brokenTier.prevTier === false) prevTier = null;
                else if (brokenTier.prevTier) prevTier = brokenTier.prevTier;
            }

            const factory = factoryMap.get(name)!;
            if (nextTier) {
                factory.nextTier = nextTier;
            }
            if (prevTier) {
                factory.prevTier = prevTier;
            }
        }
    }

    async function generate() {
        factoryExportArray.sort((a, b) => a.Id.localeCompare(b.Id));
        const { factoryMap, recipeDictionaryArray } = await generateFactories();
        generateTiers(factoryMap);
        return {
            factoryMap,
            recipeDictionaryArray,
        };
    }

    return {
        generate,
    };
}
