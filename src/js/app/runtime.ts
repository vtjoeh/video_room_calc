/* Shared editor state and synchronous startup wiring for the classic browser scripts. */

declare const APP_VERSION: string;
declare const BUILD_VERSION: string;

interface Window {
    convertMetersFeet: VrcUtilityApi['convertMetersFeet'];
}

type WallBuilderState = 'none' | 'firstNode' | 'writing';

interface WallBuilderSnapPoint extends GeometryPoint {
    mode: 'end' | 'line';
    node: KonvaDrawNode | null;
    corners: GeometryPoint[];
    rotation: number;
    isOuter: boolean;
    centerA: GeometryPoint;
    centerB: GeometryPoint;
}

interface WallBuilderSnapshot {
    state: WallBuilderState;
    lastX: number;
    lastY: number;
    beforeX: number;
    beforeY: number;
    rotation: number;
    startSnap: WallBuilderSnapPoint | null;
}

interface BundleDragSnapshot {
    target: KonvaDrawNode;
    startPos: GeometryPoint;
    others: Map<KonvaDrawNode, GeometryPoint>;
}

interface GroupDragSnapshot extends BundleDragSnapshot {
    groupId: string;
}

interface CustomItemDragSnapshot extends BundleDragSnapshot {
    customItemId: string;
}

interface BundleDriftPosition extends GeometryPoint {
    rotation: number;
    id: string | null;
    data_deviceid: string | null;
    data_groupId: string | null;
    data_customItemId: string | null;
}

interface BundleDriftSnapshot {
    source: string;
    target: KonvaDrawNode | null;
    targetId: string | null;
    startedAt: number;
    positions: Map<KonvaDrawNode, BundleDriftPosition>;
    kind: 'rotation' | 'translation';
}

interface FloorPlanLibraryPick {
    rec: StoredFloorPlan;
    id: string;
}

function requiredRuntimeElement(id: string): HTMLElement;
function requiredRuntimeElement<T extends HTMLElement>(id: string, type: new() => T): T;
function requiredRuntimeElement(id: string, type: new() => HTMLElement = HTMLElement): HTMLElement {
    const element = document.getElementById(id);
    if (!(element instanceof type)) throw new Error(`Unexpected element #${id}`);
    return element;
}

const version = APP_VERSION;  /* single source of truth is js/version.js, loaded before this file -- also read by sw.js to auto-bump the PWA cache */

/* Module-split aliases. window.convertMetersFeet is exposed for the inline onChange handler in RoomCalculator.html. */
const convertToUnit = window.VRC.util.convertToUnit;

const convertToMeters = window.VRC.util.convertToMeters;

const convertMetersFeet = window.VRC.util.convertMetersFeet;

const dummyMenuKey = window.VRC.dummyMenuKey;

const migrateLegacyCeilingKitMounts = window.VRC.migrations!.migrateLegacyCeilingKitMounts!;

const workspaceDesignerImport = window.VRC.io.workspaceDesignerImport;

window.convertMetersFeet = convertMetersFeet;

const isCacheImages = true; /* Images for Canvas are preloaded in case of network disruption while being mobile. Turn to false to save server downloads */

let perfectDrawEnabled = false; /* Konva setting. Turning off helps with performance but reduces image quality of canvas.  */

let versionQueryString: string | undefined;

let timerQRcodeOn: number | undefined;

let roomCanvas = "roomCanvas"; // roomCanvas will replace videoRoomCalcSVG

let pxOffset = 50; // margin on the picture in pixels

let pyOffset = pxOffset;

let outerwallPxOffset = pxOffset;

let outerwallPyOffset = pxOffset;

let scale = 50; /* Scale of image. initial value.  Will be recalculated before drawing image */

let divRmContainerDOMRectwidth: number | undefined;

let roomWidth = 20;  /* initial values */

let roomLength = 20;  /* initial values */

let isRotatingRoom = false; /* keep track if the room is being rotated */

let blockKeyActions = false; /* keep key inputs from happening */

let isActiveRoomPart = false; /* keep track if the VRC is in an Active Room Part */

let activeRoomPartItem: PlacedItemRecord | null | undefined; /* keep track of Node when isActiveRoomPart = true */

let roomPartZoomUndoBaselineEntry: unknown = null; /* undoArray top captured at zoom-in; undo auto-unzooms once it resurfaces (all in-room edits undone) */

let activeRoomLength: number | undefined; /* on zoom of a Room Part, keep track of the active Room Length or Room Width */

let activeRoomWidth: number | undefined;

let activeRoomY = 0;

let activeRoomX = 0;

let activeRoomAbsPoints: GeometryPoint[] | undefined; /* array of points defining the active room */

let multiUpdateMode = false;

let itemCount = 0; /* Keeps track of number of items in the roomObj when writing to the canvas, used for troubleshooting */

let postMessageToWorkspaceCount = 0; /* for troubleshooting, count the number of times to send the postMessageToWorkspace message */

let trNodesLength = 0; /* Keep track of the active trNodeLength */

/* Cached at tr.on('transformstart'): does selection contain any Group/CustomItem rect? Gates per-frame refresh*DetailsFromCanvas() calls during rotation. Selection can't change mid-rotation. */
let _bundleInRotateSelection = false;

let mobileDevice: 'iOS' | 'Android' | 'RoomOS' | 'Tesla' | 'false' | undefined; /* Either 'true' / 'false' as a string */

let windowOuterWidth = window.outerWidth;  //  keep track of outer width/height for room zoom

let windowOuterHeight = window.outerHeight;

let pxLastGridLineY: number | undefined;

let roomName = '';

let defaultWallHeight = 2.5; /* meters. Overwritten by Wall Height field */

let copyTrNodes: KonvaDrawNode[] = []; /* used to hold a copy of trNodes during manipulation of the tr.nodes() */

let roomObjItemsMap: Map<string, PlacedItemRecord> = new Map();  /* keep track of all roomObj.items with a map for faster finding */

let canvasNodesMap: Map<string, KonvaDrawNode | PlacedItemRecord> = new Map();  /* keep track of all Nodes with a corresponding roomObj.items with a map for faster finding */

let allGuideLines: KonvaDrawNode[] = []; /* keep track of all guide-line nodes to delete later */

const defaultWorkspaceTab = "https://designer.webex.com/#/room/custom"; /* URL for custom rooms. Internal test against "https://prototypes.cisco.com/roomdesigner-007/#/room/custom"; */

let newWorkspaceTab = defaultWorkspaceTab;

const floatingWorkspaceTheme = 'light';

let defaultWorkspaceTestSite = 'https://designer.webex.com/#/room/custom'; /* if the URL is not http://collabexperience.com, then use the test site */

let workspaceWindow: Window | null | undefined; /* window representing the workspace designer window being open */

let iFrameWorkspaceWindow: HTMLIFrameElement | null | undefined; /* Window representing the iframe */

let firstLoad = true; /* set to false after onLoad is run the first time */

let zoomValue = 100;

let smallItemsHighlight = false; /* keep track if small items have a highlight */

let sizeToAddOultine = 500; /* mm size to make small items highlighted */

let workspaceDesignerTestUrl: string | null | undefined; /* used to store workspace designer URL when testing only */

let toolTipTextTimeout: number | undefined; /* timer used for toolTipText on coverage buttons */

let toolTipTextTimeout2: number | undefined; /* timer used for toolTipText2 on coverage buttons */

let lastSelectedNodePosition: KonvaDrawNode | undefined; /* keep track of the last node selected, make a structured clone of it to keep track of position */

let lastTrNodesWithShading: KonvaDrawNode[] = []; /* keep track of the TR Nodes that have shading */

let _alertDialogDontShowKey: string | null = null; /* active alertDialog dontShowAgainKey; saved to localStorage on a checked close */

let rightClickMenuDialogLastPosition: Partial<GeometryPoint> = {}; /* last position of the rightClickMenuDialog when last opened. Used when updating the position. */

let isLoadingTemplate = false;  /* used to keep track if a template is loading */

let loadTemplateTime = 500; /* in milliseconds, the time to wait before attempting to load another template. This number is increased for RoomOS */

const GUIDELINE_OFFSET = 5;

let pageLoadTimeBeforeAddresBarUpdate = 3000; /* ms: time to allow the page to fully update before writing to the address bar.  If too early, Konva/canvas is not fully loaded and provides incorrect information */

let addressBarUpdate = false;  /* keep track if the address bar querystring has been updated. Used for onload. */

let qrCodeButtonsVisible = false;

let onePersonCrop: number | undefined; // values will change when unit changes m * ft/m

let twoPersonCrop: number | undefined; // values will change when unit changes m * ft/m

let onePersonZoom: number | undefined;

let twoPersonZoom: number | undefined;

let defaultOnePersonCrop = 2.1; // default in meters

let defaultTwoPersonCrop = 3.2;  // default in meters

let drawScaledLineMode = false; /* False by default.  True when scaled line is being drawn */

let touchesLength = 0; /* hold the e.touches.length on start for a touch device */

/* Equipment-tile touch drag gating: long-press to arm drag (so finger swipes scroll the tile list instead). Desktop uses eager preventDefault. */
const TOUCH_DRAG_HOLD_MS = 300;        /* long-press threshold (ms)      */

const TOUCH_DRAG_MOVE_TOL_PX = 10;     /* >this px before arm => scroll  */

let _touchDragArmed = false;           /* true once long-press timer fires */

let _touchDragTimer: number | null = null;            /* setTimeout handle while pending  */

let _touchDragStart: GeometryPoint & { target: EventTarget | null } | null = null;            /* { x, y, target } at touchstart   */

let stage = new Konva.Stage({ container: 'canvasDiv', name: 'theCanvas', id: 'theId' });

let layerGrid = new Konva.Layer({
    name: 'layerGrid',
});

let layerBackgroundImageFloor = new Konva.Group({
    name: 'layerBackgroundImageFloor'
})

const sessionId = crypto.randomUUID(); /* Each browser session has a unique sessionId to keep track of statistics. No cookies used for this. */

const startTime = new Date(Date.now()); /* startTime is for statistics */

const clientTimeStamp = startTime.toUTCString();

let fullShareLink: string | undefined;

let fullShareLinkCollabExpBase: string | undefined; /* fullSharelink used the full domain and path.  shareLinkCollabExpBase only uses https://collabexperience.com/?x= */

let _layerUrlEncodeMap: Record<string, number> = {}; /* maps layerid → URL layer number (20+), rebuilt by createShareableLink() */

let _groupUrlEncodeMap: Record<string, number> = {}; /* maps groupid → URL group number (1+), rebuilt by createShareableLink() */

let _customItemUrlEncodeMap: Record<string, number> = {}; /* maps customitemid → URL customItem number (1+), rebuilt by createShareableLink() */

/* Synchronous mirror of IDB STORE_CUSTOMITEMS baseIds; reconciled on every write. */
let lastAction = "load";

let isBackgroundImageFloorFileLoad = false; /* keep track if the backgroundImageFloor is being loaded as part of a JSON file */

let quickSetupState = 'disabled'; /* QuickSetupState states are changed by program to 'update', 'disabled' or 'insert' to see if quick setup menu works */

let primaryDeviceIsAllInOne = false; /* keep track if the primary device is all in one */

let roomObj: RoomObject = {
    roomId: createRoomId(),
    name: '',
    version,
    unit: 'feet',
    room: { roomWidth: 26, roomLength: 20, roomHeight: '' },
    software: '',
    authorVersion: '',
    items: [],
    trNodes: [],
    workspace: {
        removeDefaultWalls: false,
        addCeiling: false,
        theme: 'standard'
    },
    overlaysVisible: {
        cameraCoverage: true,
        displayDistanceCoverage: true,
        microphoneCoverage: true,
        gridLines: true,
        speakerCoverage: true,
        overlayLabels: false
    },
    multiRoomFloorPlanMode: false,
    layers: getDefaultLayers(),
    groups: [],
    customItems: []
};

let _lastMultiRoomOverviewMenuState: boolean | null = null; /* last overview state menus were built for; rebuild only when it flips */

/* Snapshot of sibling + rect start positions for member-direct drag follow. */
let _groupDragSnapshot: GroupDragSnapshot | null = null;

/* CustomItem drag-follow state (parallels Group drag-follow above). */
let _customItemDragSnapshot: CustomItemDragSnapshot | null = null;

/* Drift detection (opt-in diagnostic via window.VRC.debugDriftDetection). Reports to window.VRC._driftReports[]. Tolerances: 0.5px x/y, 0.01° rotation. */
let _driftCheckSnapshot: BundleDriftSnapshot | null = null;

/* Quick Add palette library cache. Loaded on dialog open, cleared on close. */
let _customItemQuickAddRecordsCache: Record<string, unknown>[] = [];

let _customItemQuickAddRecordsLoading: Promise<Record<string, unknown>[]> | null = null; /* in-flight fetch Promise */

/* Per-baseId debounce timers for maybeAutoSaveCustomItemEdit; 750ms coalesces drag-frame storms into one IDB upsert. */
const _customItemAutoSaveTimers = new Map<string, number>();

const _CUSTOM_ITEM_AUTO_SAVE_DEBOUNCE_MS = 750;

/* Edit Custom Item dialog (Quick Add ellipsis); cascades Name/Author/Description to every canvas instance with matching baseId on save. */
let _customItemEditDialogBaseId: string | null = null;

/* Dim locked-layer nodes to 0.7× original opacity (idempotent via data_lockOpacityApplied). */
const LAYER_LOCK_OPACITY = 0.7;

const ROOM_PART_GHOST_OPACITY = 0.35;

const ROOM_PART_COVERAGE_PREFIXES: readonly string[] = ['audio~', 'speaker~', 'fov~', 'dispDist~'];

/* dialogTextInsert pending-insert state for wdText/vrcText; set by openTextInsertDialog(), consumed/reset by confirmTextInsertFromDialog(). */
let _pendingTextInsertDeviceid: string | null = null;

let _pendingInsertAttrs: Record<string, unknown> | null = null;

/* displayCustom AVIXA DISCAS BDM coverage: FV = IH x %EH x 2, CV = max(0, IH + IO) x 1.732; only non-default inputs stored, geometry always derived — formulas and the deliberate ADM omission are documented in CLAUDE.md "Custom Reach Display". */
const DISCAS_DEFAULT_PERCENT_EL = 3;

const DISCAS_DEFAULT_ASPECT = 1.78;      /* 16:9 */

const DISCAS_EYE_SEATED_M = 1.2;         /* AVIXA standard eye levels: 1200mm (48") seated */

const DISCAS_EYE_STANDING_M = 1.5;       /* 1500mm (62") standing */

let _discasDialogMode: 'insert' | 'edit' | null = null;      /* 'insert' | 'edit' */

let _discasPendingAttrs: Record<string, unknown> | null = null;    /* insert mode: attrs waiting for the dialog */

let _discasEditItemId: string | null = null;      /* edit mode: id of the item being edited */

let _discasConfirmed = false;

let _discasCloseWired = false;

/* Speaker Reach (test-mode): per-item simple/cone/spl coverage overrides, geometry always derived — see CLAUDE.md "Speaker Reach". */
const SPKR_DEFAULT_CONE_ANGLE = 90;    /* deg — typical conical ceiling speaker (-6 dB angle) */

const SPKR_DEFAULT_SENSITIVITY = 86;   /* dB SPL at 1 W / 1 m */

const SPKR_DEFAULT_POWER = 2;          /* W continuous — defaults chosen so the computed reach (~4.5 m) lands near the generic front speaker's 4 m spec */

const SPKR_DEFAULT_TARGET_SPL = 76;    /* dB SPL at the farthest listener (speech + headroom) */

let _spkrEditItemId: string | null = null;

window.updateFillSwatch = updateFillSwatch;

/* Session-only target layer for new items (Add Items to: dropdown); not persisted in roomObj/URL. */
let currentAddLayerId = '0';

let defaultRoomSurfaces = {
    leftwall: { type: 'regular', acousticTreatment: true },
    videowall: { type: 'regular', acousticTreatment: false },
    rightwall: { type: 'regular', acousticTreatment: false },
    backwall: { type: 'regular', acousticTreatment: false }
}

roomObj.roomSurfaces = structuredClone(defaultRoomSurfaces);

let unit: RoomUnit = roomObj.unit;

let gridToggleState = 'room';

let toggleButtonOnColor = '#4169E1';

let toggleButtonOffColor = '#800000';

let undoArray: unknown[] = [];

let redoArray: unknown[] = [];

let priorUndoArrayHasData = false; /* set true at boot iff at least one IndexedDB 'undoEntries' (or legacy-localStorage-migrated) entry holds a roomObj snapshot with non-empty `items`. An empty IDB undo stack OR a stack containing only empty-room boot-push snapshots from prior sessions leaves this false — used to gate the "Reload last design" tile in the new-room dialog so the user is never sent into another empty room. Recomputed by `refinePriorHadData` inside bootHydrateThenOnLoad AFTER the legacy items/overlay migrations run, so the check sees the canonical flat-array `items` shape that `roomObjHasAnyItems` expects. */

let newRoomDialogOpenCount = 0;    /* incremented every time openNewRoomDialog() runs; used so the "Reload last design" tile only appears on the very first open after page load */

let roomLoadedFromXQuery = false;  /* set true when the room was loaded from a `?x=` shareable-link querystring; suppresses the "Reload last design" tile so the user can't accidentally clobber a freshly-shared design with an unrelated previous-session restore */

let itemsOffStageId: string[] | undefined; /* represents the ID of devices that are not on the stage and not visible to the user. They will not show up in the URL and will be hidden:true in the Workspace Designer.  They are kept during a session in case a room is being resized */

/* Subset of itemsOffStageId that a zoomed Room Part still DRAWS: anything outside the room but still on
 * the Room Canvas. Drawn greyed and editable here, exported by the room that owns it. */
let roomPartCanvasOnlyIds: string[] = [];

/* What the last pass actually greyed, so an item that stops being canvas-only can be brought back to
 * full opacity. Without it the grey would be one-way and would stop meaning "not exported from here". */
let roomPartGhostedIds: string[] = [];

let maxUndoArrayLength = 100; /* Undo amount in active memory.  Local storage will be less. */

let undoArrayTimer: ReturnType<typeof setTimeout> | undefined; /* timer pepare for saving to the undoArray so that undoArray entries are limited */

let undoArrayTimeDelta = 500; /* ms between saves to undoArray after changes to roomObj */

let touchConsecutiveCount = 0; /* Holds consecutive tapping to zoom out on mobile devices when stuck on the canvas.  Needed if user zooms web page on canvas. Ignored on RoomOS and non-touch devices. */

let touchConsectiveCoutTimer: number | undefined; /* timer to hold consective taps */

let rotateResetTrNodeTimer: number | undefined; /* Timer to reset the tr node after rotation. The tr node does not like items moved manually, so detach nodes first, then reattach after change. */

let defaultWallHighlightTimer: number | undefined; /* timer to make sure default walls highlight gets turned of */

let highlightedSelectNodeTimer: number | undefined; /* when cameras or other objects are highlighted, this insures it gets turned off */

let rightClickTouchTimer: number | undefined; /* timer to allow for right click menu on touch */

let rightClickTouchTimerDelta = 1500;

let characterLimitWarningTimer: number | undefined; /* timer for how long before showing the */

let characterLimitWarningShow = true;

let vpnTestTimer: number | undefined; /* time to see if the VPN is working */

let postMessageToWorkspaceTimer: number | undefined; /* timer to wait until postingMessage to workspace designer */

let currentDefaultWall: DefaultWallName = 'leftwall'; /* 'leftwall', 'rightwall', 'videowall', backwall' */

let stageOriginalWidth: number | undefined;

let stageOriginalLength: number | undefined;

let stageOriginalset = false;

let qrCodeAlwaysOn = false; /* QrCode is only used on RoomOS devices.  Adding &qr to the query string turns on the qrCode options */

let testProduction = false; /* For forcing to test production crosslaunch */

let testNew = false; /* used to toggle on new features */

let testiFrame = false; /* testing iFrame settings, only works on internal Cisco Workspace Designer test site */

let testiFrameInitialized = false; /* Keep track if the testing iFrame settings */

let testOffset = false; /* shows a field that configures xOffset and yOffset which is used in the items workspaceKey */

let zoomScaleX = 1;  /* zoomScaleX zoomScaleY used clicking the + or - button to zoom. */

let zoomScaleY = 1;

const PADDING = 100;

let flexItemDivName = 'flexItem-Div'; /* name of the equipment */

let kGroupLines = new Konva.Group();

let dx = 0; /* dx & dy change based on scrolling when zoomed */

let dy = 0;

let panScrollableOn = false; /* Keeps state if the canvas is scrollable */

let selecting = false; /* keeps state if in the process of selecting 2 points */

let clickedOnItemId = ''; /* keeps track of single clicked on items */

let isSelectingTwoPointsOn = false; /* Keeps state if selecting 2 points to scale background image */

let isMeasuringToolOn = false; /* keeps state of the measuring tool when selecting two points */

let isWallBuilderOn = false; /* keeps state if the wall builder feature is on */

let isShiftKeyDown = false; /* keeps state of shift key */

let isPolyBuilderOn = false; /* keeps state if the isPolyBuilderOn */

let polyBuilderMode = ''; /* '', 'customPathEditor', 'polyRoom' */

let simplePathEditorId = ''; /* keep track of id of node being edited in polyBuilder */

let isWallWriterOn2 = false;

let wallBuilderWritingState: WallBuilderState = 'none'; /* none, firstNode, writing */

let isWallWriterWriting = false;

let selectingOuterWall = false; /* if an outerwall is clicked on, turn true to keep selectionRectangle from happening */

let movingBackgroundImage = false; /* Keeps state if moving background image */

let isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

let scrollContainer = requiredRuntimeElement('scroll-container');

/* mm - displayDepth, DisplayHeight, displayWidth, diagonalInches are used as a ratio to determine size of display based on diagonal inches */
const { displayDepth, displayHeight, displayWidth, displayDepth_2, displayHeight_2, displayWidth_2, diagonalInches, displayDepth21_9, displayHeight21_9, displayWidth21_9, displayDepth21_9_2, displayHeight21_9_2, displayWidth21_9_2, diagonalInches21_9 } = window.VRC.items.displayMetrics!;

/*************************************************/
let canvasPixel = { x: 0, y: 0 };

/* Workspace Designer keys — data lives in js/items/workspaceKey.js. */
const workspaceKey = window.VRC.workspaceKey;

/* Certified-display catalogue — data lives in js/items/certifiedDisplays.js. */
const certifiedDisplays = (window.VRC && window.VRC.certifiedDisplays) || [];

/* Insert messages live in js/items/menuItemsAndMessages.js. */
const insertMessages = (window.VRC && window.VRC.insertMessages) || [];

let layerSelectionBox = new Konva.Layer({
    name: 'layerSelectionBox'
});

let clipShadingBorder = {  /* Outside of the border/wall guidance is feature are not used */
    x: pxOffset,
    y: pyOffset,
    width: Number(activeRoomLength) * scale,
    height: Number(activeRoomWidth) * scale,
}

let microphoneCoverage = new Konva.Group({
    name: 'microphoneCoverage',
    clip: clipShadingBorder,
});

let displayDistanceCoverage = new Konva.Group(
    {
        name: 'displayDistanceCoverage',
        clip: clipShadingBorder,
    }
)

let speakerCoverage = new Konva.Group(
    {
        name: 'speakerCoverage',
        clip: clipShadingBorder,
    }
)

let cameraCoverage = new Konva.Group({
    name: 'cameraCoverage',
    clip: clipShadingBorder,
});

let overlayLabels = new Konva.Group({
    name: 'overlayLabels',
});

let allCoverageGroups = [microphoneCoverage, displayDistanceCoverage, cameraCoverage, speakerCoverage, overlayLabels];

let isAllCoverageGroupHidden = false; /* keep track if the coverGroups is hidden */

let layerTransform = new Konva.Layer(
    { name: 'layerTransform' },
);

let groupVideoDevices = new Konva.Group({
    name: 'videoDevices',
});

let groupMicrophones = new Konva.Group({
    name: 'microphones',
});

let groupChairs = new Konva.Group({
    name: 'chairs',
})

let groupTables = new Konva.Group({
    name: 'tables',
})

let groupStageFloors = new Konva.Group({
    name: 'stageFloors',
})

let groupDisplays = new Konva.Group({
    name: 'displays',
})

let groupSpeakers = new Konva.Group({
    name: 'speakers',
})

let groupTouchPanels = new Konva.Group({
    name: 'touchPanels',
})

let groupBoxes = new Konva.Group(
    {
        name: 'boxes',
    }
)

let groupRooms = new Konva.Group(
    {
        name: 'rooms',
    }
)

/* MultiRoom overview: per-room default-walls + door previews (visual only). */
let groupRoomPartWallsPreview = new Konva.Group({
    name: 'roomPartWallsPreview',
    listening: false,
})

let windowPatternImage: HTMLImageElement | null = null; /* cached wallWindowBackground image for window-wall preview fill */

let allNodeShapeGroups = [groupRooms, groupBoxes, groupTouchPanels, groupSpeakers, groupDisplays, groupStageFloors, groupTables, groupChairs, groupMicrophones, groupVideoDevices];

/* Group rects live in their own Konva group, rendered behind all items */
let groupGroupRects = new Konva.Group({
    name: 'groupGroupRects',
});

/* CustomItem rects: behind items, above group rects (see stageAddLayers()). */
let groupCustomItemRects = new Konva.Group({
    name: 'groupCustomItemRects',
});

let titleGroup = new Konva.Group(
    {
        name: 'titleGroup',
    }
)

let txtAttribution = new Konva.Text(
    {
        name: 'txtAttribution',
    }
)

/* create a background image floorplan  to load */
let backgroundImageFloor: HTMLImageElement = new Image();

if (localStorage.getItem('testNew') === 'true') {
    testNew = true;
} else {
    testNew = false;
}

/* tr is the Transformer that does the selection and rotation magic for Konva.  It exists in its own group. */
let tr = new Konva.Transformer({
    resizeEnabled: false,
    flipEnabled: false,
    rotationSnaps: [0, 45, 90, 135, 180, 225, 270, 315, 360],
    name: 'theTransformer',
    rotateAnchorOffset: 25,
    /* ignoreStroke: true — without it, stroke-inclusive bbox vs stroke-exclusive node pos drifts the un-dragged corner per resize frame. See notes/TECH_NOTES_KONVA.md (footgun #27). */
    ignoreStroke: true,
});

/* PowerPoint-style snap-to-objects during resize; snapResizeBoundBox is a hoisted function declaration defined in js/input/snapping.js. */
tr.boundBoxFunc(snapResizeBoundBox);

registerTransformerDragHandlers();

/* Customize the rotation / rotater anchor */
const rotateImageObj = new Image();

rotateImageObj.onload = function rotateImageObjOnload() {

    tr.anchorStyleFunc((anchor) => {
        updateRotaterAnchor(anchor);
    })
};

rotateImageObj.src = './assets/images/rotateRight.png';

let groupBackground = new Konva.Group(
    {
        name: 'backGround',
    }
)

let select2PointsRect = new Konva.Rect({
    x: 0,
    y: 0,
    fill: 'white',
    opacity: 0.01,
    name: 'select2PointsRect'
})

let wallBuilderRect = new Konva.Rect({
    x: 0,
    y: 0,
    fill: 'white',
    opacity: 0.01,
    name: 'wallBuilderRect',
})

let polyBuilderRect = new Konva.Rect({
    x: 0,
    y: 0,
    fill: 'white',
    opacity: 0.01,
    name: 'polyBuilderRect',
})

let wallWriterRect2 = new Konva.Rect({
    x: 0,
    y: 0,
    fill: 'white',
    opacity: 0.01,
    name: 'wallBuilderRect2',
})

/* panRectangle is the highest level shape used to make panning work. It is hidden until pan is enabled. Opacity always = 0 */
let panRectangle = new Konva.Rect({
    x: 0,
    y: 0,
    fill: 'white',
    preventDefault: false,
    opacity: 0,
    name: 'panRectangle',
});

let panX = 0;

let panY = 0;

let panMove = false;

/* distanceLine is used when drawing the line to scale the background floor image */
var distanceLine = new Konva.Line({
    points: [0, 0, 0, 0],
    stroke: 'red',
    strokeWidth: 1,
    lineCap: 'round',
    lineJoin: 'round',
    name: 'distanceLine',
});

layerSelectionBox.add(distanceLine);

distanceLine.hide();

/* circleStart is used when drawing the line to scale the background floor image */
let circleStart = new Konva.Circle({
    radius: 3,
    fill: 'white',
    stroke: 'black',
    strokeWidth: 1,
    name: 'circleStart',
});

layerSelectionBox.add(circleStart);

circleStart.hide();

/* circleEnd is used when drawing the line to scale the background floor image */
let circleEnd = new Konva.Circle({
    x: 20,
    y: 29,
    radius: 3,
    fill: 'white',
    stroke: 'black',
    strokeWidth: 1,
    name: 'circleEnd'
});

layerSelectionBox.add(circleEnd);

circleEnd.hide();

const measuringToolLabel = new Konva.Label({
    x: 30,
    y: 30,
    opacity: 1,
    id: 'measuringToolLabel',
    name: 'measuringToolLabel',
    listening: false,
});

measuringToolLabel.add(
    new Konva.Tag({
        fill: '#588ce5ff',
        stroke: 'white',
        strokeWidth: 1,
        pointerDirection: 'down',
        pointerWidth: 0,
        pointerHeight: 0,
        lineJoin: 'round',
        cornerRadius: 5,
        name: 'tagMeasuringToolLabel',
    })
);

const measuringToolText = new Konva.Text({
    text: 'DIST m/f',
    fontSize: 16,
    padding: 5,
    // fill: 'black',
    fill: 'white',
    name: 'measuringToolText',
})

measuringToolLabel.add(measuringToolText);

layerSelectionBox.add(measuringToolLabel);

measuringToolLabel.hide();

let lastWallBuilderRotation = 0; /* keep track of the last Wall Builder rotation */

let lastWallBuilderNode = new Konva.Circle({
    x: -1000,
    y: 0,
    radius: 3,
    stroke: 'black',
    fill: '',
    strokeWidth: 2,
    name: 'lastWallBuilderNode',
});

layerSelectionBox.add(lastWallBuilderNode);

lastWallBuilderNode.hide();

let beforeLastWallBuilderNode = new Konva.Circle({
    x: 0,
    y: 0,
    radius: 2,
    stroke: 'red',
    fill: 'red',
    strokeWidth: 2,
    name: 'beforeLastWallBuilderNode',
});

layerSelectionBox.add(beforeLastWallBuilderNode);

beforeLastWallBuilderNode.hide();

let hingeNode = new Konva.Circle({
    x: 0,
    y: 0,
    radius: 4,
    fill: '#66ff00',
    stroke: 'black',
    name: 'hingeNode',
    opacity: 0.3,
});

layerSelectionBox.add(hingeNode);

hingeNode.hide();

let degreeNode = new Konva.Circle({
    x: 0,
    y: 0,
    radius: 2,
    fill: 'black',
    stroke: 'black',
    id: 'degreeNode',
    name: 'degreeNode',
    opacity: 0.5,
});

layerSelectionBox.add(degreeNode);

degreeNode.hide();

let newStartNode = new Konva.Circle({
    x: 0,
    y: 0,
    radius: 3,
    stroke: 'black',
    strokeWidth: 0.5,
    fill: '#e764fbff',
    name: 'newStartNode',
});

layerSelectionBox.add(newStartNode);

newStartNode.hide();

let newStartNode2 = new Konva.Circle({
    x: 0,
    y: 0,
    radius: 3,
    stroke: 'black',
    strokeWidth: 0.5,
    fill: '#00fff7ff',
    name: 'newStartNode2',
});

layerSelectionBox.add(newStartNode2);

newStartNode2.hide();

let newCornerNode = new Konva.Circle({
    x: 0,
    y: 0,
    radius: 3,
    stroke: 'red',
    strokeWidth: 1,
    fill: '#6b64fbff',
    name: 'newStartNode',
});

layerSelectionBox.add(newCornerNode);

newCornerNode.hide();

let snapToWallEnabled = true; /* Wall Builder: snap new walls to existing walls */

let wallBuilderSnapPoint: WallBuilderSnapPoint | null = null; /* {x,y,mode} canvas-pixel snap target while drawing, or null */

let wallBuilderStartSnap: WallBuilderSnapPoint | null = null; /* 'end'-mode snap captured when a chain's FIRST node lands on an existing wall end; drives the start miter while drawing that first segment */

let lastInsertedWallId: string | null = null; /* id of the most recently drawn wall; excluded from snapping */

let wallBuilderCreatedWallIds: string[] = [];

let wallBuilderCreatedWallStates: WallBuilderSnapshot[] = [];

let wallSnapRect = new Konva.Rect({
    width: 20,
    height: 20,
    stroke: '#89CFF0',
    strokeWidth: 1,
    fill: '#89CFF0',
    name: 'wallSnapRect',
    listening: false,
});

layerSelectionBox.add(wallSnapRect);

wallSnapRect.hide();

let wallSnapOutline = new Konva.Line({
    stroke: 'yellow',
    strokeWidth: 2,
    closed: true,
    name: 'wallSnapOutline',
    listening: false,
});

layerSelectionBox.add(wallSnapOutline);

wallSnapOutline.hide();

const rectHeight = 10;

let wallBuilderType = 'wallStd'; /* wallStd, wallGlass or wallWindow */

let wallBuilderLabelField = ''; /* insert a data_label into the Wall Builder field */

const wallBuilderConnectorLine = new Konva.Line({
    stroke: 'grey',
    strokeWidth: 1,
    opacity: 0.5,
    name: 'wallBuilderConnectorLine'
});

wallBuilderConnectorLine.hide();

layerSelectionBox.add(wallBuilderConnectorLine);

const wallBuilderLineArray = new Konva.Line({
    stroke: 'purple',
    strokeWidth: 1,
    opacity: 0.5,
    name: 'wallBuilderLineArray'
});

wallBuilderLineArray.hide();

layerSelectionBox.add(wallBuilderLineArray);

const wallWriterConnectorLine2 = new Konva.Line({

    stroke: 'grey',
    strokeWidth: 1
});

wallWriterConnectorLine2.hide();

layerSelectionBox.add(wallWriterConnectorLine2);

registerWallBuilderPointerHandlers();

registerPolygonBuilderPointerHandlers();

/* polyRoom vertex-edit mode (floor overview only) — see CLAUDE.md "polyRoom Point Editing". */
let polyRoomEditNodeId: string | null = null;

let _polyRoomEditSuppressed = false;

let _polyRoomEditPreDragPoints: number[] | null = null;

const POLYROOM_EDIT_CIRCLE_NAME = 'polyRoomEditCircle';

const POLYROOM_EDIT_RADIUS = 4.5;

const POLYROOM_EDIT_RADIUS_HOVER = 8;

/* Clicks outside the canvas area (sidebar, header, dialogs) hide the edit circles.
 * #ContainerRoomSvg (toolbar + canvas) counts as inside so zooming keeps the mode alive. */
document.addEventListener('pointerdown', function polyRoomEditOutsideClick(ev) {
    if (!polyRoomEditNodeId) return;
    const container = document.getElementById('ContainerRoomSvg');
    if (container && ev.target instanceof Node && container.contains(ev.target)) return;
    _polyRoomEditSuppressed = true;
    removePolyRoomEditPoints();
}, true);

let wallCounter = 0;

registerWallWriterPointerHandlers();

registerMeasurePointerHandlers();

registerPanHandlers();

select2PointsRect.hide();

wallBuilderRect.hide();

wallWriterRect2.hide();

polyBuilderRect.hide();

panRectangle.hide(); /* use .hide() for panRectangle to hide, but .show() to pan on the canvas.  */

layerSelectionBox.add(wallBuilderRect);

layerSelectionBox.add(wallWriterRect2);

layerSelectionBox.add(polyBuilderRect);

layerSelectionBox.add(panRectangle);

layerSelectionBox.add(select2PointsRect);

requiredRuntimeElement('lblVersion').innerText = version +
    ((typeof BUILD_VERSION !== 'undefined' && BUILD_VERSION) ? ' build ' + BUILD_VERSION : '');

const { categories: { videoDevices, microphones, chairs, tables, displays, stageFloors, boxes, rooms },
    byId: allDeviceTypes, keyById: idKeyObj, byKey: keyIdObj } = window.VRC.items.createCatalog(scale);

addOnBlurUnitInputListener();

addOnFillInputListeners();

determineMobileDevice();

makeButtonsVisible();

addOnNumberInputListener();

setMouseEventListeners();

let mouse = { x: 0, y: 0 }; /* mouse.x .y position pixels */

let mouseUnit = { x: 0, y: 0 }; /* mouseUnit.x .y are the position on the canvas in feet or meters, properly updated for scale and zoom */

let quickAddMouse = { x: 0, y: 0 }; /* keep track of where the mouse was when initiating the toggleQuickAdd() */

let resizeWindowTimer: number | undefined;

windowResizeEvent(); /* initialize first time */

let scrollContDim = { width: 0, height: 0, rectWidth: 0, rectHeight: 0 };

/* #shareLinkCopiedBanner: 3s toast below Save dialog share button; re-click resets timer. */
let _shareLinkBannerHideTimer: number | null = null;

/* templates.js is eager-loaded, so populateTemplates() runs synchronously. Single-flight guard; returns a Promise for the existing .then(syncReloadLastDesignButton) callsite. */
let _templatesPopulationPromise: Promise<void> | null = null;

/* WD color → #RRGGBB (hex or CSS name via getComputedStyle); cached. */
let _namedColorToHexCache = new Map();

const downloadPNG = requiredRuntimeElement('downloadPNG');

downloadPNG.addEventListener('click', downloadCanvasPNG);

const downloadTransPNG = requiredRuntimeElement('downloadTransPNG');

downloadTransPNG.addEventListener('click', downloadCanvasTransPNG);

/* Equipment tab: pill row + inline search (replaces legacy subtabs / floating search). */
let _activeEquipmentCategory = 'Cameras';

let _equipmentScrollProgrammatic = false;

let _equipmentScrollProgrammaticTimer: number | null = null;

initEquipmentCategoryPills();

initEquipmentScrollSpy();

/* Eagerly populate Custom Items at boot so the panel has content on scroll. Fire-and-forget; the async .then() re-fires onEquipmentSearchChange so race-window keystrokes apply to late tiles. */
if (typeof populateCustomItemsMenuContainer === 'function') {
    populateCustomItemsMenuContainer();
}

/* Defense-in-depth: re-fire the Custom Items load on search-box focus in case the boot call failed or the library changed in another tab. Idempotent. */
(function () {
    const searchInput = document.getElementById('equipmentSearch');
    if (searchInput) {
        searchInput.addEventListener('focus', function () {
            if (typeof populateCustomItemsMenuContainer === 'function') {
                populateCustomItemsMenuContainer();
            }
        });
    }
})();

/* A text-selection drag that starts inside dialog content (e.g. selecting a value in a
 * DISCAS input) can release outside it; the browser then fires the click on the <dialog>
 * element itself, which reads as a backdrop click. Track where the pointer went DOWN and
 * only treat the click as outside when the press itself started on the backdrop. */
let dialogPointerDownOnBackdrop = false;

document.addEventListener('pointerdown', (e) => {
    dialogPointerDownOnBackdrop = e.target instanceof HTMLDialogElement;
}, true);

let canvasClipBoard: Partial<CanvasClipboard> = {};

/* allow copying items between tabs / windows of the same browsers */
window.addEventListener("storage", loadLastCopyItem);

loadLastCopyItem();

/* update once labels are created */
const labelToggle = requiredRuntimeElement('btnLabelToggle');
if (!(labelToggle instanceof HTMLButtonElement)) throw new Error('Expected #btnLabelToggle to be a button');
labelToggle.disabled = true;

let selectionRectangle = new Konva.Rect({
    fill: 'rgba(0, 110, 255, 0.3)',
    strokeWidth: 1,
    stroke: 'rgba(0, 110, 255)',
    visible: false,
    listening: false,
});

layerSelectionBox.add(selectionRectangle);

layerTransform.add(tr);

layerTransform.draw();

/* Convert wdText data_fontSize (WD pt-like units, 20pt ≈ 0.20 m) into a Konva.Text fontSize in canvas px, scaled by the current `scale` so it tracks zoom. WDTEXT_CANVAS_FONT_SCALE is an empirical glyph-height calibration. */
const WDTEXT_CANVAS_FONT_SCALE = 1.6;

/* Dimension Line label chrome ratios = legacy fixed px / typical label font px (≈16 at an 8 m room). Applied to labelKonvaFontSize so padding/stroke/corner scale with the widget. */
const LABEL_PADDING_RATIO = 6 / 16;   /* 0.375 */

const LABEL_TAG_STROKE_RATIO = 1 / 16;   /* 0.0625 */

const LABEL_TAG_CORNER_RATIO = 6 / 16;   /* 0.375 */

let timerMenuHoverButton: number | undefined;

let hoverTimeMenuButtons = 1000;

let menuExisted = false; /* used on mouseUp on menuButtons to determine if the menu existed */

addButtonListeners();

let defaultOpacity = 0.3; /* used to store the default opacity of the device */

dragElement(requiredRuntimeElement('floatingWorkspace'));

/* Room Part tolerances, all held in METERS so a feet/meters switch never changes what a saved value means.
 * Every one of these was a hardcoded constant; the Settings panel's "Room Part wall tolerance" popover
 * edits them live for testing. See CLAUDE.md "Which items a Room Part captures". */
const ROOM_PART_TOLERANCE_KEY = 'roomPartTolerance';

const ROOM_PART_TOLERANCE_DEFAULTS = Object.freeze({
    wdWallCapture: 0.10,
    wdPolyWallCapture: 0.10,
    wdEdgeCapture: 0.145,
    wdItemCapture: -0.03,
});

const ROOM_PART_TOLERANCE_LIMIT = 50; /* meters, so a stray keystroke cannot swallow the whole floor plan */

let roomPartTolerance: Record<RoomPartToleranceKey, number> = Object.assign({}, ROOM_PART_TOLERANCE_DEFAULTS);

loadRoomPartTolerance();

const ROOM_PART_TOLERANCE_MENU_ID = 'deviceMenu-roomPartTolerance';

/* Every help string spells both units out, because the boxes show whichever unit the room is in and the
 * numbers people compare them against (a 0.10 m wall) are quoted in the other one as often as not. */
const ROOM_PART_TOLERANCE_FIELDS = [
    {
        key: 'wdItemCapture',
        label: 'Items belong to this room',
        help: 'Chairs, tables, displays and video devices are measured from the inside wall face, and the default reaches inward from it, which is why it is negative. At -0.03 m / -0.098 ft an item has to sit at least that far inside the room before it counts, so furniture in the next room pushed up against the shared wall is not pulled into this one. A positive value reaches out past the inside wall face instead.',
    },
    {
        key: 'wdEdgeCapture',
        label: 'Walls and doors belong to this room',
        help: 'Walls, columns, doorways and wall Navigators sit between the two faces, so this one reaches outward from the inside wall face. The default 0.145 m / 0.476 ft clears the outside wall face, so a wall drawn anywhere between the two still counts as this room\'s.',
    },
    {
        key: 'wdWallCapture',
        label: 'How much of a long wall is kept',
        help: 'A wall running past the room is cut back to the room plus this much before it is sent. The default 0.10 m / 0.328 ft is one wall thickness, which is what lets a wall reach the corner of the outside wall face rather than stopping at the corner of the inside wall face. At 0 a wall whose centre line sits outside the room is left at full length instead of being cut.',
    },
    {
        key: 'wdPolyWallCapture',
        label: 'The same, for an irregular room',
        help: 'An irregular Room Part uses this one value for both of its cuts, the bounding box and the outline itself, so this number alone decides what it keeps. Default 0.10 m / 0.328 ft, one wall thickness, the same as above.',
    },
] as const;

/* Devices that are drawn ON the room outline rather than inside it, so membership has to reach outward
 * instead of inward: walls and columns of every flavour, plus doors, whose swing can put the whole
 * footprint on the far side of the wall they hang in. Wall Navigators mount in the hallway and share
 * the same reach. Boxes, carpets and stage floors are deliberately NOT here even though they are the
 * same wallBox family, since those sit inside a room and must not be pulled in from the neighbour. */
const ROOM_PART_EDGE_DEVICES = ['wallStd', 'wallGlass', 'wallWindow', 'wallCustomWindow',
    'wallStdHeader', 'wallGlassHeader', 'columnRect', 'navigatorWall'];

let count = 0;

let draggedElementId: string | undefined;

let draggedElement: Element | undefined;

let tempClass: string | undefined; /* used for Safari.  When dragStart, remove the class on the target item, then add back in on drop. */

/* Safari does not report the correct X, Y coord at the end of an HTML ondragend event, but does giver correct X, Y for dragevent
 therefore use last known dragevent X,Y */
let dragClientX: number | undefined;

let dragClientY: number | undefined;

/* Set 'large-container' to stage width/height.  It will get larger when there is a scrollbar. */
requiredRuntimeElement("large-container").style.width = stage.width() + 'px';

requiredRuntimeElement("large-container").style.height = stage.height() + 'px';

scrollContainer.addEventListener('scroll', repositionStage);

repositionStage();

/* Scroll-hint button: append a sticky "scroll down" chevron to each sidebar panel, shown (via `hasScrollHint`) only when overflowing and not at the bottom. Click scrolls ~80% of visible height; updateAllScrollHints() re-evaluates on resize/scroll/tab-switch. Replaces the old addScrollButton()/checkIfScrollable() with hard-coded ids + spacer divs. */

/* #equipmentScrollArea owns the Equipment tab's overflow (its .subtabcontent children are overflow:visible) so it needs its own sticky hint button rather than the per-.subtabcontent path. */
const SCROLL_HINT_PANEL_SELECTOR = '.subtabcontent, .subtabcontent2, .recentFloorPlansScroll, #equipmentScrollArea';

const SCROLL_HINT_OVERFLOW_SLOP_PX = 1;

const SCROLL_HINT_PAGE_FRACTION = 0.8;

initScrollHints();

window.addEventListener('resize', updateAllScrollHints);

/* Shared per-URL HTMLImageElement cache: many canvas items reuse the same device art, so each
 * source is decoded once instead of one Image element per node. Callbacks always fire async
 * (microtask when already loaded) so caller ordering matches the old per-item onload timing. */
const _imageElementCache: Map<string, HTMLImageElement> = new Map();

const _highlightImageDataUrlCache: Map<string, string> = new Map();

if (isCacheImages) {
    preLoadTopImages();
}

/* On-demand script loading (e.g. QR code, only needed for RoomOS). */

/* Map of src → Promise so each script loads at most once (repeat calls return the original promise, no second <script> tag). */
const _loadedScripts: Map<string, Promise<string>> = new Map();

/* Backward-compatible alias (old name still used in places / external test snippets). Remove after the Phase 3 module split. */
const setExternalScripts = loadScriptOnce;

/* Debug performance overlay (top-right, ?debug=1 or localStorage.debug==='true'): reports fps, item count, Konva node count. See notes/TECH_NOTES.md. */
const _debug: DebugOverlayState = {
    enabled: false,
    overlayEl: null,
    frames: 0,
    lastFpsTime: 0,
    fps: 0,
    rafId: null,
    refreshIntervalId: null,
};

const fileInputImage = requiredRuntimeElement('fileInputImage', HTMLInputElement);

setupDragAndDropImport()

/* wallChairs ("Row of Chairs") rendering constants. Default chair-on-center spacing 2.35 ft (≈ 0.7163 m).
 * The row is a Konva.Group: one transparent bg Rect + N Konva.Image children, each at a CONSTANT
 * DEFAULT_CHAIR_DEPTH × DEFAULT_CHAIR_SPACING footprint (chairs-top.png, edge-to-edge art so chairs touch
 * at default spacing). Chair i is placed flush with its slot start (cy = chairLengthPx/2 + i*slotPx), matching
 * expandChairs()'s WD-export contract; spacing < footprint overlaps, > footprint gaps. Row width is locked at
 * DEFAULT_CHAIR_DEPTH_<unit>. The PX image-size consts document the asset's aspect ratio only. Slot count uses
 * the same Math.round(height/spacing) as expandChairs() so canvas and export counts match. */
const DEFAULT_CHAIR_SPACING_FEET = 2.35;

const DEFAULT_CHAIR_SPACING_METERS = DEFAULT_CHAIR_SPACING_FEET / 3.28084;

const DEFAULT_CHAIR_DEPTH_METERS = 0.65;

const DEFAULT_CHAIR_DEPTH_FEET = DEFAULT_CHAIR_DEPTH_METERS * 3.28084;

const CHAIR_TILE_IMAGE_HEIGHT_PX = 87;

const CHAIR_TILE_IMAGE_WIDTH_PX = 80;

/* Hard min/max bounds for the #itemChairSpacing input; clampChairSpacing() (from updateItem()) clamps + writes back. Feet values are verbatim round numbers, not derived (the ~0.2% drift from the meter values is below input precision). */
const MIN_CHAIR_SPACING_METERS = 0.4;

const MIN_CHAIR_SPACING_FEET = 1.31;

const MAX_CHAIR_SPACING_METERS = 3;

const MAX_CHAIR_SPACING_FEET = 9.84;

/* Floor-epsilon for Math.floor(item.height/spacing + ε) chair count. Absorbs the 2dp precision loss from round(x,-2)
 * in canvasToJson/updateItem (worst-case ratio drift 0.005/0.4 = 0.0125 at min spacing). 0.02 is above that and well
 * below 0.5, so no phantom chair appears mid-drag. The old 0.0001 (IEEE-drift only) silently dropped a chair when a
 * round-trip landed just below count×spacing (e.g. N=5 → 3.58 m → 4.99807 → floor 4). Used by layoutWallChairsChildren,
 * expandChairs, updateFormatDetails, and the transformend snap. */
const WALL_CHAIRS_COUNT_EPSILON = 0.02;

/* Per-row-variant image config for layoutWallChairsChildren(). Maps a data_deviceid (an isWallChairs() member) to:
 *   src      — chair glyph asset under ./js/items/images/.
 *   rotation — degrees per per-slot Image so the chair faces +X/RIGHT at row rotation 0. 0 for back-on-LEFT
 *              assets (chairs-top.png); -90 for back-on-TOP standalone glyphs.
 *   scale    — anisotropic { across, along } (0<s≤1) shrinking each chair inside its slot (chair stays slot-centred).
 *              Lets standalone glyphs (100% frame coverage) match chairs-top.png's 95%×88.5% art ratio so all
 *              variants render the same 2.024×2.080 ft chair + along-row gap. Scalar shorthand ⇒ {s,s}; omitted ⇒ {1,1}.
 * When rotation !== 0 the Image width/height (and offsets) are swapped so the post-rotation footprint still measures
 * chairDepthPx across × chairLengthPx along. Adding a variant = one line here + isWallChairs() + EXPANDED_CHAIR_DEVICE_FOR_ROW. */
const WALL_CHAIRS_IMAGE_CONFIG: Record<string, {
    src: string; rotation?: number; scale?: number | { across?: number; along?: number };
}> = {
    /* Each Image is drawn FRAME-centred on its slot centre (matches original Row-of-Chairs + WD export). A reverted
     * draft that art-centred via a per-variant `artOffset` left a ~1.6in inset vs WD — see git history (getWallChairsImageArtOffset). */
    'wallChairs': { src: './js/items/images/chairs-top.png', rotation: 0, scale: { across: 1.00, along: 1.000 } },
    'wallChairsSwivel': { src: './js/items/images/chairsSwivelRow-top.png', rotation: 0, scale: { across: 1.00, along: 1.000 } },
    'wallChairsStool': { src: './js/items/images/chairStoolRow-top.png', rotation: 0, scale: { across: 1.00, along: 1.000 } },
};

/* Lazy HTMLImageElement cache for chair glyphs, one slot per data_deviceid (decode once per page; reused by every
 * layoutWallChairsChildren() rebuild). Sources documented in WALL_CHAIRS_IMAGE_CONFIG above. */
const _wallChairsImageCache = new Map<string, HTMLImageElement>(); /* deviceId -> HTMLImageElement */

const _wallChairsImagePending = new Map<string, Array<(image: HTMLImageElement) => void>>(); /* deviceId -> Array<callback> */

/* Build/rebuild a wallChairs Konva.Group's children: one transparent bg Rect spanning full bounds (stable Transformer
 * bbox + clicks in gaps still select the row) plus N Konva.Image chair slots at a CONSTANT DEFAULT_CHAIR_DEPTH ×
 * DEFAULT_CHAIR_SPACING footprint (spacing < footprint overlaps, > gaps; width/glyph never distort). Slot count matches
 * expandChairs() so canvas == export. Destroy-and-rebuild every call (cheap: small count, bitmap cached module-level). */
/* ---- Room Kit EQX composite render ---- */
let _eqxDisplayOverlayImage: HTMLImageElement | null = null;

/* Map a wallChairs-family row's data_deviceid to the standalone-chair id each member emits on WD/DXF/xConfig export
 * (those defs supply workspaceKey + DXF block). Picking the id here is the only knob a new Row-of-X variant needs. */
const EXPANDED_CHAIR_DEVICE_FOR_ROW: Record<string, { id: string; name: string }> = {
    'wallChairs': { id: 'chair', name: 'Chair' },
    'wallChairsSwivel': { id: 'chairSwivel', name: 'Swivel Chair' },
    'wallChairsStool': { id: 'chairHigh', name: 'Stool Chair' },
};

const rotatePoint = ({ x, y }: GeometryPoint, rad: number): GeometryPoint => {
    const rcos = Math.cos(rad);
    const rsin = Math.sin(rad);
    return { x: x * rcos - y * rsin, y: y * rcos + x * rsin };
};

let lastKeyDownMovement = false;  /* keeps track if the last key command was a keyDown on the canvas to capture keyUp */

document.addEventListener('keydown', onKeyDown);

document.addEventListener('keyup', onKeyUp);

registerFloorPlanUpload();

/* "Recent Floor Plans" library (IDB-backed): prior floor plans as Blobs, shown via a thumbnail dialog. A button (not <select>, which wouldn't re-fire `change`) opens it; object URLs are revoked on close. */
let _recentFloorPlansActiveObjectUrls: string[] = [];

/* Floor-plan picker: if the IDB record has a saved scale, prompt fit-vs-saved via dialogFloorPlanScaleChoice, else auto-fit. Pick is stashed here between applyFloorPlanFromLibrary() and loadPickedFloorPlanWithScaleChoice(). */
let _pendingFloorPlanPick: FloorPlanLibraryPick | null = null;

/* Hook dialog close → revoke blob: URLs. */
(function wireRecentFloorPlansDialogClose() {
    const dialog = document.getElementById('dialogRecentFloorPlans');
    if (!dialog) return;
    dialog.addEventListener('close', function () {
        revokeActiveRecentFloorPlanObjectUrls();
    });
})();

/* Cancel scale-choice dialog → drop stashed pick. */
(function wireFloorPlanScaleChoiceDialogClose() {
    const dialog = document.getElementById('dialogFloorPlanScaleChoice');
    if (!dialog) return;
    dialog.addEventListener('close', function () {
        _pendingFloorPlanPick = null;
    });
})();

/* Eager refresh so count is accurate before user opens the subtab. */
setTimeout(function () { refreshRecentFloorPlansDropdown(); }, 200);

/* Clipboard image paste sets the Room Floor Plan background; active when the mouse is over #ContainerInputs and the target isn't a text field, so text paste is never hijacked. */
let isMouseOverContainerInputs = false;

const containerInputsEl = document.getElementById('ContainerInputs');

if (containerInputsEl) {
    containerInputsEl.addEventListener('pointerenter', () => { isMouseOverContainerInputs = true; });
    containerInputsEl.addEventListener('pointerleave', () => { isMouseOverContainerInputs = false; });
}

registerFloorPlanPaste();

const fileJsonUpload = requiredRuntimeElement('fileUpload');
if (!(fileJsonUpload instanceof HTMLInputElement)) throw new Error('Expected #fileUpload to be an input');

registerRoomFileUpload();

registerWorkspaceMessages();

/* addDefaultsToWorkspaceObj() - looks at workspaceKey and compares to videoDevices, chairs, displays and microphones and adds the first role, model or color to the workspaceKey - overwriting if it already exists */
addDefaultsToWorkspaceObj();

window.VRC = window.VRC || {};

window.VRC.roomFile = window.VRC.roomFile || {};
window.VRC.roomFile.buildRoomObjJsonPayload = buildRoomObjJsonPayload;

tooltipTitleHover();

tooltip2Hover();

let rightClickMenuDialogId = 'rightClickMenuId';

let mouseOverRightClickMenu = false; /* is the mouse over the rightclick menu */

/* Per-item Group / CustomItem ellipse menu. Anchored to the clicked
 * .itemEllipseBtn (fixed-position popover). Menu contents derive from
 * `tr.nodes()`, not from which button was clicked. CustomItem actions
 * live ONLY here (not on the right-click menu); only Group/Ungroup are
 * shared between the two surfaces. See CLAUDE.md → ellipse menu. */
const ITEM_ACTIONS_MENU_ID = 'itemActionsMenu';

window.addEventListener('touchstart', (e) => {
    const touch = e.touches[0]; // Get the first touch point
    if (touch) logMouseMovements(touch);
});

window.addEventListener('touchstart', (e) => {
    const touch = e.touches[0]; // Get the first touch point
    if (touch) logMouseMovements(touch);
});

window.addEventListener('touchmove', (e) => {
    clearTimeout(rightClickTouchTimer);
});

document.addEventListener('pointerdown', event => {

    const rightClickMenu = document.getElementById(rightClickMenuDialogId);
    if (rightClickMenu && event.target instanceof Node && !rightClickMenu.contains(event.target)) {
        closeRightClickMenu();
    }

});

/* Quick Add is a positioned div (not a <dialog> with a backdrop), so close it on any
 * pointerdown outside its box. Openers can't self-close it: button/menu opens happen on
 * `click` (after pointerup) and the Space-key path has no pointer event at all. */
document.addEventListener('pointerdown', event => {

    const quickDialog = document.getElementById('dialogQuickAdd');
    if (quickDialog && quickDialog.style.display === 'flex' && event.target instanceof Node && !quickDialog.contains(event.target)) {
        toggleQuickAdd(false);
    }

});

registerSaveMenuControls();

/* ================================================================ */
/* Split View Panel — state, constants, and all functions           */
/* ================================================================ */
var splitViewState: SplitViewRuntimeState = {
    isActive: false,
    isDragging: false,
    rightWidthPct: 0,
    iframeLoaded: false
};

window.addEventListener('vrc:themechange', syncSplitViewTheme);

/* New snap zones (right panel %):                              */
/*   0  - 12%  -> close                                         */
/*   12 - 25%  -> snap to 25%                                   */
/*   25 - 75%  -> stay at dragged value                         */
/*   75 - 88%  -> snap back to 75%                              */
/*   88 - 100% -> snap to 100%                                  */
let SPLIT_VIEW_CLOSE_PCT = 12;

let SPLIT_VIEW_MIN_PCT = 25;

let SPLIT_VIEW_MAX_PCT = 75;

let SPLIT_VIEW_FULL_PCT = 88;

let SPLIT_VIEW_DEFAULT_PCT = 33;
