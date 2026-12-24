export function makeProductId(id: string) {
    if (id.startsWith('Product_')) id = id.substring('Product_'.length);
    if (id.startsWith('Virtual_')) id = id.substring('Virtual_'.length);
    return id;
}

export const InternalProducts = {
    Research: 'Internal_Research',
    Worker: 'Internal_Worker',
} as const;
