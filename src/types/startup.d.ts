interface UndoRedoHydrationState {
    undo: unknown;
    redo: unknown;
    priorHadData: unknown;
}

interface StartupIdbStore {
    hydrateUndoRedoFromIdb(): Promise<UndoRedoHydrationState>;
}

interface Window {
    idbStore?: StartupIdbStore;
}

interface VrcNamespace {
    constants: { SCRIPT_MIGRATE_LEGACY_ITEMS: string };
    migrations?: { migrateLegacyItemsShape(snapshot: unknown): void };
}

declare const VRC: VrcNamespace;
declare let undoArray: unknown[];
declare let redoArray: unknown[];
declare let priorUndoArrayHasData: boolean;
declare let addressBarUpdate: boolean;
declare const pageLoadTimeBeforeAddresBarUpdate: number;
declare let snapToWallEnabled: boolean;
declare let firstLoad: boolean;
declare const tr: { rotationSnaps(angles: number[]): void };

declare function updateExportCustomItemsButtonState(): void;
declare function roomObjHasAnyItems(snapshot: unknown): boolean;
declare function ensureOverlaysVisibleDefaulted(snapshot: unknown): void;
declare function rehydrateBackgroundImageFromIdb(): void;
declare function loadScriptOnce(path: string): Promise<void>;
declare function ensureTemplatesPopulated(): void;
declare function redirectToCollabExpereince(): void;
declare function updateSelectVideoDeviceOptions(): void;
declare function getQueryString(): void;
declare function saveToUndoArray(): void;
declare function postHeartbeat(): void;
declare function createEquipmentMenu(): void;
declare function addEventUpdateItemsDropDown(): void;
declare function makeButtonsVisible(): void;
declare function updateRemoveDefaultWallsCheckBox(): void;
declare function updateModeStatusBadge(): void;
