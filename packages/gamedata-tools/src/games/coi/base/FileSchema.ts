import { z } from 'zod';

import {
    animalFarmSchema,
    categorySchema,
    contractSchema,
    cropSchema,
    dataCenterSchema,
    edictSchema,
    factoryBasicSchema,
    farmSchema,
    fertilizerSchema,
    housingSchema,
    officeSchema,
    productSchema,
    rainwaterHarvesterSchema,
    reactorSchema,
    researchLabSchema,
    serverRackSchema,
    settlementClinicSchema,
    settlementModuleSchema,
    trainDepotSchema,
    trainSchema,
    transportSchema,
    vehicleDepotSchema,
    vehicleSchema,
    wagonSchema,
    wasteSortingPlantSchema,
} from './schema.js';

export const categoryFileSchema = z.object({
    category: z.array(categorySchema),
});

export const contractFileSchema = z.object({
    contract: z.array(contractSchema),
});

export const productFileSchema = z.array(productSchema);

export const factoryBasicFileSchema = z.object({
    factory_basic: z.array(factoryBasicSchema),
});

export const factoryAdvancedFileSchema = z.object({
    farm: z.array(farmSchema),
    animal_farm: z.array(animalFarmSchema),
    reactor: z.array(reactorSchema),
    research_lab: z.array(researchLabSchema),
    waste_sorting_plant: z.array(wasteSortingPlantSchema),
    rainwater_harvester: z.array(rainwaterHarvesterSchema),
    data_center: z.array(dataCenterSchema),
    vehicle_depot: z.array(vehicleDepotSchema),
    train_depot: z.array(trainDepotSchema),
    office: z.array(officeSchema),
});

export const factoryAdvancedItemFileSchema = z.object({
    crop: z.array(cropSchema),
    fertilizer: z.array(fertilizerSchema),
    server_rack: z.array(serverRackSchema),
});

export const settlementFileSchema = z.object({
    settlement_module: z.array(settlementModuleSchema),
    settlement_clinic: z.array(settlementClinicSchema),
    edict: z.array(edictSchema),
    housing: z.array(housingSchema),
});

export const transportFileSchema = z.object({
    transport: z.array(transportSchema),
    vehicle: z.array(vehicleSchema),
    train: z.array(trainSchema),
    wagon: z.array(wagonSchema),
});

export const versionFileSchema = z.object({
    ExtractTime: z.string(),
    GameVersion: z.object({
        Update: z.string(),
        Version: z.string(),
        Build: z.string(),
    }),
});
