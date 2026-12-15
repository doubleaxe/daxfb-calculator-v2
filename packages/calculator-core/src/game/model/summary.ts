import type { Values } from '@daxfb/shared/types/UtilityTypes.js';

import { type GameItemBase, GameItemTypeBase } from '../parser/index.js';
import type { FlowChartModelBase } from './types.js';

export const SummaryType = {
    Input: 1,
    Output: 2,
    Cost: 3,
} as const;

export type SummaryTypeType = Values<typeof SummaryType>;

export type SummaryItem = {
    item: GameItemBase;
    totalCount: number;
};

export type SummaryTotal = {
    items: SummaryItem[];
    sampleItem: GameItemBase;
    totalCount: number;
    type: number;
};

export type SummaryIoTotal = {
    summaryType: SummaryTypeType;
    totals: SummaryTotal[];
};

export type SummaryTotals = SummaryIoTotal[];

type SummaryItemMap = Map<string, SummaryItem>;
type SummaryTempMap = Map<number, SummaryItemMap>;

export function calculateSummary(flowChart: FlowChartModelBase) {
    const gameData = flowChart.gameData;
    const inputByType: SummaryTempMap = new Map();
    const outputByType: SummaryTempMap = new Map();
    const costByItem: SummaryItemMap = new Map();
    for (const factory of flowChart.factories) {
        for (const ioPort of factory.selectedRecipe?.ioPorts ?? []) {
            if (ioPort.linksCount) {
                //summary only takes open ends into account
                continue;
            }
            const cpsTotal = ioPort.combinedFlowTotal;
            if (!cpsTotal) {
                continue;
            }
            const ioPortByType = ioPort.isInput ? inputByType : outputByType;
            const ioPortType = ioPort.type ?? GameItemTypeBase.Unknown;
            let ioByItem = ioPortByType.get(ioPortType);
            if (!ioByItem) {
                ioByItem = new Map();
                ioPortByType.set(ioPortType, ioByItem);
            }

            let summary = ioByItem.get(ioPort.key ?? '');
            if (ioPort.key && !summary) {
                const item = gameData.getGameItem(ioPort.key);
                if (item) {
                    summary = {
                        item,
                        totalCount: 0,
                    };
                    ioByItem.set(ioPort.key, summary);
                }
            }
            if (summary) {
                summary.totalCount += cpsTotal;
            }
        }

        if (factory.cost) {
            for (const cost of factory.cost) {
                let summary = costByItem.get(cost.name);
                if (!summary) {
                    const item = gameData.getGameItem(cost.name);
                    if (item) {
                        summary = {
                            item,
                            totalCount: 0,
                        };
                        costByItem.set(cost.name, summary);
                    }
                }
                if (summary) {
                    summary.totalCount += cost.count;
                }
            }
        }
    }

    const costByType: SummaryTempMap = new Map(costByItem.size ? [[GameItemTypeBase.Unknown, costByItem]] : []);

    //sorted map
    const summaryResult: SummaryTotals = [];
    for (const { ioPort: ioPortByType, summaryType } of [
        { ioPort: inputByType, summaryType: SummaryType.Input },
        { ioPort: outputByType, summaryType: SummaryType.Output },
        { ioPort: costByType, summaryType: SummaryType.Cost },
    ]) {
        if (!ioPortByType.size) {
            continue;
        }

        const totals: SummaryTotal[] = [];
        for (const [ioPortType, ioByItem] of ioPortByType) {
            const items: SummaryItem[] = [];
            let sampleItem: GameItemBase | undefined;
            let totalCount = 0;
            for (const summary of ioByItem.values()) {
                items.push(summary);
                sampleItem ??= summary.item;
                totalCount += summary.totalCount;
            }
            if (!items.length || sampleItem === undefined) {
                continue;
            }
            items.sort((a, b) => a.item.order - b.item.order);
            totals.push({
                items,
                type: ioPortType,
                sampleItem,
                totalCount,
            });
        }

        //from energy to unknown
        totals.sort((a, b) => b.type - a.type);

        summaryResult.push({
            summaryType,
            totals,
        });
    }
    return summaryResult;
}
