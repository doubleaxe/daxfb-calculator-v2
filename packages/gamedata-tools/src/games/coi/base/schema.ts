import { z } from 'zod';

export const localizedStringSchema = z.object({
    Id: z.string(),
    Text: z.string(),
});

export const quantitySchema = z.object({
    Id: z.string(),
    Quantity: z.number(),
});

export const recipeSchema = z.object({
    Id: z.string(),
    Name: localizedStringSchema,
    DurationTicks: z.number(),
    Duration: z.number(),
    PowerMultiplier: z.number(),
    Inputs: z.array(quantitySchema),
    Outputs: z.array(quantitySchema),
    InvisibleInputs: z.array(quantitySchema).nullable().optional(),
    InvisibleOutputs: z.array(quantitySchema).nullable().optional(),
    RecyclablesOutput: quantitySchema.nullable().optional(),
});

export const categorySchema = z.object({
    Id: z.string(),
    Name: localizedStringSchema,
    Order: z.number(),
    ParentCategory: z.string().nullable(),
    Subcategories: z.array(z.string()),
});

export const contractSchema = z.object({
    Id: z.string(),
    ProductToBuy: z.string(),
    QuantityToBuy: z.number(),
    ProductToPayWith: z.string(),
    QuantityToPayWith: z.number(),
    UpointsPerMonth: z.number(),
    UpointsPer100ProductsBought: z.number(),
    UpointsToEstablish: z.number(),
    MinReputationRequired: z.number(),
});

export const productSchema = z.object({
    Id: z.string(),
    Name: localizedStringSchema,
    IsRadioactive: z.boolean(),
    SourceProduct: quantitySchema.nullable(),
    MaxQuantityPerTransportedProduct: z.number(),
    IsStorable: z.boolean(),
    Radioactivity: z.number(),
    IsWaste: z.boolean(),
    IsRecyclable: z.boolean(),
    Type: z.string(),
});

const machineFields = {
    Id: z.string(),
    Name: localizedStringSchema,
    Workers: z.number(),
    ConstructionCost: z.array(quantitySchema),
    MaintenanceCost: quantitySchema,
    ElectricityConsumed: z.number(),
    ElectricityGenerated: z.number(),
    ComputingConsumed: z.number(),
    ComputingGenerated: z.number(),
    PrevTier: z.string().nullable(),
    NextTier: z.string().nullable(),
    Categories: z.array(z.string()),
    Recipes: z.array(recipeSchema),
};

export const factoryBasicSchema = z.object(machineFields);

export const farmSchema = z.object({
    ...machineFields,
    WaterCollectedPerDay: quantitySchema,
    FertilityReplenishPerDay: z.number(),
    YieldMultiplier: z.number(),
    DemandsMultiplier: z.number(),
    HasIrrigationAndFertilizerSupport: z.boolean(),
    IsGreenhouse: z.boolean(),
    WaterEvaporationPerDay: z.number(),
});

export const animalFarmSchema = z.object({
    ...machineFields,
    Animal: z.string(),
    AnimalsCapacity: z.number(),
    Carcass: z.string(),
    AnimalsBornPer100AnimalsPerMonth: z.number(),
    CarcassMultiplier: z.number(),
    FoodPerAnimalPerMonth: quantitySchema,
    WaterPerAnimalPerMonth: quantitySchema,
    ProducedPerAnimalPerMonth: quantitySchema,
    FoodBufferCapacity: z.number(),
    WaterBufferCapacity: z.number(),
    CarcassBufferCapacity: z.number(),
    ProducedBufferCapacity: z.number(),
});

export const reactorFuelPairSchema = z.object({
    FuelIn: z.string(),
    SpentFuelOut: z.string(),
    DurationTicks: z.number(),
    Duration: z.number(),
});

export const reactorEnrichmentStepSchema = z.object({
    FuelMultiplier: z.number(),
    BreedingRatio: z.number(),
    SteamReductionDiv: z.number(),
});

export const reactorEnrichmentSchema = z.object({
    InputProduct: z.string(),
    OutputProduct: z.string(),
    ProcessedPerLevel: z.number(),
    BuffersCapacity: z.number(),
    DefaultEnrichmentStep: z.number(),
    EnrichmentSteps: z.array(reactorEnrichmentStepSchema),
});

export const reactorSchema = z.object({
    ...machineFields,
    MaxPowerLevel: z.number(),
    WaterInPerPowerLevel: quantitySchema,
    SteamOutPerPowerLevel: quantitySchema,
    DurationTicks: z.number(),
    Duration: z.number(),
    FuelCapacity: z.number(),
    MinFuelToOperate: z.number(),
    FuelPairs: z.array(reactorFuelPairSchema),
    CoolantIn: z.string(),
    CoolantOut: z.string(),
    Enrichment: reactorEnrichmentSchema.nullable(),
});

export const researchLabSchema = z.object({
    ...machineFields,
    UnityMonthlyCost: z.number(),
    UpointsCategory: z.string(),
    TierIndex: z.number(),
    DurationTicks: z.number(),
    Duration: z.number(),
    SciencePerRecipe: z.number(),
    SciencePerMinute: z.number(),
    ConsumedPerRecipe: quantitySchema.nullable(),
    OutputProduct: z.string().nullable(),
    InputBufferCapacity: z.number(),
    OutputBufferCapacity: z.number(),
    EmissionIntensity: z.number().nullable(),
});

export const wasteSortingPlantSchema = z.object({
    ...machineFields,
    SupportedInputs: z.array(quantitySchema),
    InputBuffersCapacity: z.number(),
    OutputBuffersCapacity: z.number(),
    DurationTicks: z.number(),
    Duration: z.number(),
});

export const rainwaterHarvesterSchema = z.object({
    ...machineFields,
    WaterProto: z.string(),
    Capacity: z.number(),
    WaterCollectedPerDay: z.number(),
});

export const dataCenterSchema = z.object({
    ...machineFields,
    RacksCapacity: z.number(),
    CoolantIn: z.string(),
    CoolantOut: z.string(),
    CoolantCapacity: z.number(),
});

export const vehicleDepotSchema = z.object({
    ...machineFields,
    SpawnIntervalTicks: z.number(),
    SpawnInterval: z.number(),
    DoorOpenDurationTicks: z.number(),
    DoorOpenDuration: z.number(),
    BuildableEntities: z.array(z.string()),
});

export const trainDepotSchema = z.object({
    ...machineFields,
    MaxStoredOfEachCarType: z.number(),
    NumServiceLanes: z.number(),
    TrainLengthLimit: z.number(),
    DoorOpenDurationTicks: z.number(),
    DoorOpenDuration: z.number(),
    MaxSpeedTilesPerTick: z.number(),
});

export const officeSchema = z.object({
    ...machineFields,
    ConsumedPerRecipe: quantitySchema,
    OutputProduct: z.string(),
    InputBufferCapacity: z.number(),
    OutputBufferCapacity: z.number(),
    DurationForRecipeTicks: z.number(),
    DurationForRecipe: z.number(),
    MaxComputingBoostSteps: z.number(),
    ComputingCostPerBoostStep: z.array(z.number()),
    BonusPointsPerBoostStep: z.array(z.number()),
});

export const cropSchema = z.object({
    Id: z.string(),
    Name: localizedStringSchema,
    ProductProduced: quantitySchema.nullable(),
    ConsumedWaterPerDay: z.number(),
    ConsumedFertilityPerDay: z.number(),
    MinFertilityToStartGrowth: z.number(),
    DaysToGrow: z.number(),
    MonthsToGrow: z.number(),
    DaysToSurviveWithNoWater: z.number().nullable(),
    RequiresGreenhouse: z.boolean(),
    PlantByDefault: z.boolean(),
    IsEmptyCrop: z.boolean(),
});

export const fertilizerSchema = z.object({
    Id: z.string(),
    Name: localizedStringSchema,
    FertilityPerQuantity: z.number(),
    MaxFertility: z.number(),
});

export const serverRackSchema = z.object({
    Id: z.string(),
    Name: localizedStringSchema,
    ConsumedPowerPerTick: z.number(),
    CreatedComputingPerTick: z.number(),
    ProductToAddThis: quantitySchema,
    ProductToRemoveThis: quantitySchema,
    CoolantInPerMonth: z.number(),
    CoolantOutPerMonth: z.number(),
    Maintenance: z.number(),
});

export const settlementModuleSchema = z.object({
    ...machineFields,
    PopsNeed: z.string(),
    InputProduct: z.string(),
    OutputProduct: z.string().nullable(),
    ConsumedPerPopPerMonth: z.number(),
    ProducedPerPopPerMonth: z.number(),
    InputBufferCapacity: z.number(),
    OutputBufferCapacity: z.number(),
    EmissionIntensity: z.number().nullable(),
    StayConnectedToLogisticsByDefault: z.boolean(),
    AnimateOnlyWhenServicingPops: z.boolean(),
});

export const settlementClinicSupplySchema = z.object({
    Product: z.string(),
    UpointsWhenProvided: z.number(),
    HealthPointsWhenProvided: z.number(),
    MortalityDeductionWhenProvided: z.number(),
});

export const settlementClinicSchema = z.object({
    ...machineFields,
    PopsNeed: z.string(),
    BuffersCount: z.number(),
    CapacityPerBuffer: z.number(),
    SuppliesConsumedPerHundredPopsPerMonth: z.number(),
    EmissionIntensity: z.number(),
    Supplies: z.array(settlementClinicSupplySchema),
});

export const edictPropertySchema = z.object({
    Property: z.string(),
    Value: z.number(),
});

export const edictSchema = z.object({
    Id: z.string(),
    Name: localizedStringSchema,
    Category: z.string(),
    MonthlyUpointsCost: z.number(),
    IsGeneratingUnity: z.boolean(),
    IsAdvanced: z.boolean(),
    PreviousTier: z.string().nullable(),
    NextTier: z.string().nullable(),
    Type: z.string(),
    PopsGrowthBoost: z.number().optional(),
    MonthlyPopsEvictionRate: z.number().optional(),
    DiseaseReduction: z.number().optional(),
    WorkersToWithhold: z.number().optional(),
    PropertyGroup: z.string().optional(),
    PropertiesToApply: z.array(edictPropertySchema).optional(),
    ConsumptionDiff: z.number().optional(),
});

export const housingNeedIncreaseSchema = z.object({
    Need: z.string(),
    Increase: z.number(),
});

export const housingUnityIncreaseSchema = z.object({
    Needs: z.array(z.string()),
    Increase: z.number(),
});

export const housingSchema = z.object({
    ...machineFields,
    Capacity: z.number(),
    UpointsCapacity: z.number(),
    NeedsIncreases: z.array(housingNeedIncreaseSchema),
    UnityIncreases: z.array(housingUnityIncreaseSchema),
});

export const transportSchema = z.object({
    Id: z.string(),
    Name: localizedStringSchema,
    Workers: z.number(),
    ConstructionCost: z.array(quantitySchema),
    MaintenanceCost: quantitySchema,
    PrevTier: z.string().nullable(),
    NextTier: z.string().nullable(),
    Categories: z.array(z.string()),
    ConstructionDurationTicks: z.number(),
    ConstructionDuration: z.number(),
    MaxQuantityPerTransportedProduct: z.number(),
    TransportedProductsSpacing: z.number(),
    SpeedPerTick: z.number(),
    ThroughputPerTick: z.number(),
    ThroughputPer60: z.number(),
    ProductSpacingWaypoints: z.number(),
    ProductSpacing: z.number(),
    CanGoUpDown: z.boolean(),
    CanBeBuried: z.boolean(),
    BaseElectricityCost: z.number(),
    AllowMixedProducts: z.boolean(),
});

export const fuelTankSchema = z.object({
    Id: z.string(),
    Product: z.string(),
    SecondaryProduct: z.string().nullable(),
    WasteProduct: z.string().nullable(),
    PollutionPercent: z.number(),
    IdleFuelConsumption: z.number(),
    Capacity: z.number(),
    DurationTicks: z.number(),
    Duration: z.number(),
    PrimaryProductAmount: z.number(),
    SecondaryProductAmount: z.number(),
    ConsumedPer60: z.number(),
    SecondaryConsumedPer60: z.number(),
});

export const vehicleSchema = z.object({
    Id: z.string(),
    Name: localizedStringSchema,
    Workers: z.number(),
    ConstructionCost: z.array(quantitySchema),
    MaintenanceCost: quantitySchema,
    NextTier: z.string().nullable(),
    VehicleQuotaCost: z.number(),
    IsAmphibious: z.boolean(),
    BuildDurationTicks: z.number(),
    BuildDuration: z.number(),
    MaxForwardsSpeed: z.number(),
    MaxBackwardsSpeed: z.number(),
    Acceleration: z.number(),
    Braking: z.number(),
    FuelTank: fuelTankSchema,
    Capacity: z.number().optional(),
    ProductType: z.string().nullable().optional(),
    VehicleGroup: z.string().optional(),
    MaxMiningDistance: z.number().optional(),
    MaxMiningOceanDepth: z.number().optional(),
    TreeHarvestDistance: z.number().optional(),
    Product: z.string().optional(),
    TreePlantDistance: z.number().optional(),
});

export const trainSchema = z.object({
    Id: z.string(),
    Name: localizedStringSchema,
    Workers: z.number(),
    ConstructionCost: z.array(quantitySchema),
    MaintenanceCost: quantitySchema,
    Type: z.string(),
    EnginePowerKw: z.number(),
    StartingTractiveEffort: z.number(),
    ElectricityConsumed: z.number(),
    FuelTank: fuelTankSchema,
    CarLength: z.number(),
    MaxSpeed: z.number(),
    MassTonsWhenEmpty: z.number(),
    MassTonsWhenFull: z.number(),
    BrakingForceKn: z.number(),
    SubCarCount: z.number(),
    BuildDurationTicks: z.number(),
    BuildDuration: z.number(),
});

export const wagonSchema = z.object({
    Id: z.string(),
    Name: localizedStringSchema,
    Workers: z.number(),
    ConstructionCost: z.array(quantitySchema),
    MaintenanceCost: quantitySchema,
    Type: z.string(),
    CarLength: z.number(),
    MaxSpeed: z.number(),
    MassTonsWhenEmpty: z.number(),
    MassTonsWhenFull: z.number(),
    BrakingForceKn: z.number(),
    SubCarCount: z.number(),
    BuildDurationTicks: z.number(),
    BuildDuration: z.number(),
    Capacity: z.number().optional(),
    SubCarCapacity: z.number().optional(),
    ProductType: z.string().optional(),
    IsRadiationShielded: z.boolean().optional(),
});

export type LocalizedStringExport = z.infer<typeof localizedStringSchema>;
export type QuantityExport = z.infer<typeof quantitySchema>;
export type RecipeExport = z.infer<typeof recipeSchema>;
export type CategoryExport = z.infer<typeof categorySchema>;
export type ContractExport = z.infer<typeof contractSchema>;
export type ProductExport = z.infer<typeof productSchema>;
export type FactoryBasicExport = z.infer<typeof factoryBasicSchema>;
export type FarmExport = z.infer<typeof farmSchema>;
export type AnimalFarmExport = z.infer<typeof animalFarmSchema>;
export type ReactorExport = z.infer<typeof reactorSchema>;
export type ResearchLabExport = z.infer<typeof researchLabSchema>;
export type WasteSortingPlantExport = z.infer<typeof wasteSortingPlantSchema>;
export type RainwaterHarvesterExport = z.infer<typeof rainwaterHarvesterSchema>;
export type DataCenterExport = z.infer<typeof dataCenterSchema>;
export type VehicleDepotExport = z.infer<typeof vehicleDepotSchema>;
export type TrainDepotExport = z.infer<typeof trainDepotSchema>;
export type OfficeExport = z.infer<typeof officeSchema>;
export type CropExport = z.infer<typeof cropSchema>;
export type FertilizerExport = z.infer<typeof fertilizerSchema>;
export type ServerRackExport = z.infer<typeof serverRackSchema>;
export type SettlementModuleExport = z.infer<typeof settlementModuleSchema>;
export type SettlementClinicExport = z.infer<typeof settlementClinicSchema>;
export type EdictExport = z.infer<typeof edictSchema>;
export type HousingExport = z.infer<typeof housingSchema>;
export type TransportExport = z.infer<typeof transportSchema>;
export type FuelTankExport = z.infer<typeof fuelTankSchema>;
export type VehicleExport = z.infer<typeof vehicleSchema>;
export type TrainExport = z.infer<typeof trainSchema>;
export type WagonExport = z.infer<typeof wagonSchema>;
