import type { SnapshotBase } from '#core/game/model/index.js';

import { ActionBase } from '../Action.js';

export class ClearFlowChartAction extends ActionBase {
    private __snapshot: SnapshotBase | undefined;

    override redo() {
        const flowChart = this.__flowChartModel;
        if (!flowChart) return;
        this.__snapshot ??= flowChart.saveToSnapshot();
        flowChart.clear();
    }
    override undo() {
        const flowChart = this.__flowChartModel;
        const snapshot = this.__snapshot;
        if (!flowChart || !snapshot) return;
        snapshot.loadFromSnapshot();
        flowChart.requestSolveGraph();
    }
}
