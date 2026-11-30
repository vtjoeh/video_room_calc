interface RoomTemplate {
    id: string;
    name: string;
    url: string;
    image?: string;
    note?: string;
    noteUrl?: string;
}

interface KonvaContainerLike {
    getChildren(): KonvaDrawNode[];
}

interface KonvaStageLike extends KonvaDrawNode, KonvaContainerLike {
    container(): HTMLDivElement;
    destroy(): void;
    add(...layers: KonvaLayerLike[]): this;
    size(size: { width: number; height: number }): this;
    getPointerPosition(): GeometryPoint | null;
    toDataURL(options?: { pixelRatio?: number; mimeType?: string }): string;
    width(): number;
    width(value: number): this;
    height(): number;
    height(value: number): this;
    find(selector: string | ((node: KonvaDrawNode) => boolean)): KonvaDrawNode[];
    findOne(selector: string): KonvaDrawNode | null;
}

interface InventoryCanvasNode extends TransformableKonvaNode {
    width(): number;
    width(value: number): this;
    height(): number;
    height(value: number): this;
    image(): HTMLImageElement | undefined;
    image(value: HTMLImageElement): this;
}

interface KonvaCanvasEvent<T extends Event = Event> {
    target: KonvaDrawNode;
    currentTarget: KonvaDrawNode;
    evt: T;
    cancelBubble?: boolean;
}

interface KonvaTransformLike {
    copy(): KonvaTransformLike;
    invert(): KonvaTransformLike;
    point(point: GeometryPoint): GeometryPoint;
}

interface KonvaDrawNode extends InventoryCanvasNode {
    draw(): this;
    findAncestor(selector: string, includeSelf?: boolean, stopNode?: KonvaDrawNode): KonvaDrawNode | undefined;
    setAttrs(attrs: KonvaNodeOptions): this;
    dragDistance(distance: number): this;
    scale(point: GeometryPoint): this;
    position(): GeometryPoint;
    position(point: GeometryPoint): this;
    getLayer(): KonvaLayerLike | null;
    scaleX(): number;
    scaleX(value: number): this;
    scaleY(): number;
    scaleY(value: number): this;
    attrs: Record<string, unknown>;
    [key: string]: unknown;
    getChildren(): KonvaDrawNode[];
    findOne?(selector: string): KonvaDrawNode | null | undefined;
    data_groupId?: string | null;
    data_customItemId?: string | null;
    data_layerId?: string;
    getClientRect(options?: { skipShadow?: boolean; skipStroke?: boolean; skipTransform?: boolean; relativeTo?: KonvaDrawNode }): { x: number; y: number; width: number; height: number };
    getParent(): KonvaGroupLike | null;
    name(): string;
    name(value: string): this;
    clone(): this;
    getAbsoluteTransform(top?: KonvaStageLike): KonvaTransformLike;
    destroy(): void;
    getTransform(): KonvaTransformLike;
    off(events?: string): this;
    on<T extends Event = Event>(event: string, listener: (event: KonvaCanvasEvent<T>) => void): this;
    show(): this;
    hide(): this;
    data_origFill?: string;
    data_origStroke?: string;
    data_origStrokeWidth?: number;
    data_origOpacity?: number;
    fill(): string | undefined;
    fill(color: string | undefined): this;
    stroke(): string | undefined;
    stroke(color: string | undefined): this;
    strokeWidth(): number;
    strokeWidth(width: number): this;
    strokeEnabled(enabled: boolean): this;
    strokeScaleEnabled(enabled: boolean): this;
    cornerRadius(radius: number): this;
    hitStrokeWidth(width: number): this;
    fillRadialGradientColorStops(stops: (number | string)[]): this;
    fillRadialGradientStartPoint(value: GeometryPoint): this;
    fillRadialGradientStartRadius(value: number): this;
    fillRadialGradientEndPoint(value: GeometryPoint): this;
    perfectDrawEnabled(enabled: boolean): this;
    dash(segments: number[]): this;
    shadowColor(color: string): this;
    shadowBlur(radius: number): this;
    shadowEnabled(enabled: boolean): this;
    fillPatternImage(image: HTMLImageElement | null): this;
    fillPatternRepeat(repeat: string): this;
    fillPatternScale(scale: GeometryPoint): this;
    fillPatternOffset(offset: GeometryPoint): this;
    fillRadialGradientEndRadius(): number;
    fillRadialGradientEndRadius(radius: number): this;
    destroyChildren(): this;
    zIndex(index: number): this;
    moveToTop(): boolean;
    visible(): boolean;
    visible(value: boolean): this;
    isVisible(): boolean;
    opacity(): number;
    opacity(value: number): this;
    rotation(): number;
    rotation(value: number): this;
    offsetX(): number;
    offsetX(value: number): this;
    offsetY(): number;
    offsetY(value: number): this;
    listening(): boolean;
    listening(value: boolean): this;
    absolutePosition(): GeometryPoint;
    absolutePosition(position: GeometryPoint): this;
    isDragging(): boolean;
    draggable(): boolean;
    draggable(value: boolean): this;
    moveTo(layer: KonvaGroupLike): this;
}

interface KonvaPathLike extends KonvaDrawNode {
    data(path: string): this;
    getSelfRect(): { x: number; y: number; width: number; height: number };
}

interface KonvaTextLike extends KonvaDrawNode {
    padding(value: number): this;
    text(value: string): this;
    fontSize(value: number): this;
}

interface KonvaArrowLike extends KonvaLineLike {
    pointerLength(length: number): this;
    pointerWidth(width: number): this;
}

interface KonvaContextLike extends CanvasRenderingContext2D {
    fillStrokeShape(shape: KonvaDrawNode): void;
    strokeShape(shape: KonvaDrawNode): void;
}

interface KonvaShapeOptions extends KonvaNodeOptions {
    sceneFunc?: (context: KonvaContextLike, shape: KonvaDrawNode) => void;
    hitFunc?: (context: KonvaContextLike, shape: KonvaDrawNode) => void;
}

interface KonvaShapeLike extends KonvaDrawNode {
    sceneFunc(draw: (context: KonvaContextLike, shape: KonvaDrawNode) => void): this;
    getSelfRect(): { x: number; y: number; width: number; height: number };
}

interface KonvaCircleLike extends KonvaDrawNode {
    radius(): number;
    radius(radius: number): this;
}

interface KonvaLineLike extends KonvaDrawNode {
    closed(closed: boolean): this;
    points(points: number[]): this;
    points(): number[];
}

interface KonvaGroupLike extends KonvaDrawNode, KonvaContainerLike {
    clip(bounds: { x: number; y: number; width: number; height: number }): this;
    findOne(selector: string): KonvaDrawNode | undefined;
    add(...nodes: KonvaDrawNode[]): this;
    find(selector: string | ((node: KonvaDrawNode) => boolean)): KonvaDrawNode[];
}

interface KonvaLayerLike extends KonvaGroupLike {
    destroyChildren(): this;
    batchDraw(): this;
    getIntersection(point: GeometryPoint): KonvaDrawNode | null;
    draw(): this;
    data_scale?: number;
    data_pxOffset?: number;
    data_pyOffset?: number;
}

interface KonvaNodeOptions {
    id?: string;
    name?: string;
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    opacity?: number;
    visible?: boolean;
    listening?: boolean;
    draggable?: boolean;
    [option: string]: unknown;
}

interface KonvaTransformerBox {
    x: number;
    y: number;
    width: number;
    height: number;
    rotation: number;
}

interface KonvaTransformerAnchor extends KonvaDrawNode {
    cornerRadius(radius: number): this;
}

interface KonvaTransformerLike extends KonvaGroupLike {
    nodes(): KonvaDrawNode[];
    nodes(nodes: KonvaDrawNode[]): void;
    shouldOverdrawWholeArea(enabled: boolean): this;
    forceUpdate(): void;
    borderStrokeWidth(width: number): this;
    getActiveAnchor(): string | null;
    rotationSnaps(angles: number[]): void;
    enabledAnchors(anchors: string[]): this;
    resizeEnabled(enabled: boolean): this;
    isDragging(): boolean;
    boundBoxFunc(callback: (oldBox: KonvaTransformerBox, newBox: KonvaTransformerBox) => KonvaTransformerBox): this;
    anchorStyleFunc(callback: (anchor: KonvaTransformerAnchor) => void): this;
}

interface KonvaGlobal {
    pixelRatio: number;
    getAngle(angle: number): number;
    Util: {
        haveIntersection(left: { x: number; y: number; width: number; height: number }, right: { x: number; y: number; width: number; height: number }): boolean;
    };
    Stage: new(options: KonvaNodeOptions & { container: HTMLElement | string }) => KonvaStageLike;
    Layer: new(options?: KonvaNodeOptions) => KonvaLayerLike;
    Group: new(options?: KonvaNodeOptions) => KonvaGroupLike;
    Label: new(options: KonvaNodeOptions) => KonvaGroupLike;
    Tag: new(options: KonvaNodeOptions) => KonvaDrawNode;
    Text: new(options: KonvaNodeOptions) => KonvaTextLike;
    Circle: new(options: KonvaNodeOptions) => KonvaCircleLike;
    Path: new(options: KonvaNodeOptions) => KonvaPathLike;
    Shape: new(options: KonvaShapeOptions) => KonvaShapeLike;
    Arrow: new(options: KonvaNodeOptions) => KonvaArrowLike;
    Wedge: new(options: KonvaNodeOptions) => KonvaCircleLike;
    Arc: new(options: KonvaNodeOptions) => KonvaDrawNode;
    Rect: new(options: KonvaShapeOptions) => KonvaShapeLike;
    Line: new(options: KonvaNodeOptions) => KonvaLineLike;
    Image: new(options: KonvaNodeOptions & { image?: HTMLImageElement | HTMLCanvasElement | null }) => KonvaDrawNode;
    Transformer: new(options: KonvaNodeOptions) => KonvaTransformerLike;
}

interface VisibilityNode {
    visible(visible: boolean): void;
}

interface DebugOverlayState {
    enabled: boolean;
    overlayEl: HTMLDivElement | null;
    lastFpsTime: number;
    frames: number;
    fps: number;
    rafId: number | null;
    refreshIntervalId: ReturnType<typeof setInterval> | null;
}

interface TransformableKonvaNode {
    data_deviceid?: string;
    data_zPosition?: number | string;
    id(): string;
    id(value: string): this;
    x(): number;
    x(value: number): this;
    y(): number;
    y(value: number): this;
}

interface VrcNamespace {
    constants: VrcConstantsApi;
    migrations?: {
        migrateLegacyItemsShape?: (snapshot: unknown) => unknown;
        migrateLegacyCeilingKitMounts?: (snapshot: unknown) => number;
    };
}

declare const VRC: VrcNamespace;

interface SplitViewRuntimeState {
    iframeLoaded: boolean;
    isActive: boolean;
    rightWidthPct: number;
    isDragging: boolean;
}

interface Window {
    Konva: KonvaGlobal;
}

declare const Konva: KonvaGlobal;
interface SvgSanitizeAttribute {
    attrName: string;
    attrValue: string;
    keepAttr: boolean;
}

declare const DOMPurify: {
    sanitize(value: string, options?: { USE_PROFILES: { svg: boolean; svgFilters: boolean }; ADD_TAGS: string[] }): string;
    addHook(name: 'uponSanitizeAttribute', callback: (node: Element, data: SvgSanitizeAttribute) => void): void;
    removeHook(name: 'uponSanitizeAttribute'): void;
    removed?: unknown[];
};

/* Synchronous startup calls into classic scripts that load before the runtime. */

declare function qrcode(version: number, errorCorrection: 'L' | 'M' | 'Q' | 'H'): {
    addData(data: string): void;
    make(): void;
    createImgTag(): string;
};
