interface ThumbnailPart {
    data_deviceid: string;
    x?: number | string;
    y?: number | string;
    width?: number | string;
    height?: number | string;
    rotation?: number | string;
    cornerRadius?: number | number[];
    data_fill?: string;
    data_opacity?: number | string;
    data_labelField?: unknown;
}
interface ThumbnailRecord {
    width?: number | string;
    height?: number | string;
    customItemParts?: ThumbnailPart[];
}
interface ThumbnailShape extends KonvaDrawNode {
    fill(value: string): this;
    fillRadialGradientStartPoint(value: { x: number; y: number }): this;
    fillRadialGradientStartRadius(value: number): this;
    fillRadialGradientEndPoint(value: { x: number; y: number }): this;
    fillRadialGradientEndRadius(value: number): this;
    fillRadialGradientColorStops(value: Array<string | number>): this;
}
interface ThumbnailLayer {
    add(node: KonvaDrawNode): this;
    getClientRect(options: { skipTransform: boolean; skipStroke: boolean }): { x: number; y: number; width: number; height: number };
    scale(value: { x: number; y: number }): this;
    position(value: { x: number; y: number }): this;
    draw(): void;
    batchDraw(): void;
}
interface ThumbnailImageNode extends KonvaDrawNode {
    image(): HTMLImageElement | undefined;
    image(value: HTMLImageElement): this;
    stroke(value: string): this;
    strokeWidth(value: number): this;
    strokeScaleEnabled(value: boolean): this;
    fill(value: string): this;
}
interface ThumbnailCanvasContext extends CanvasRenderingContext2D {
    fillStrokeShape(shape: ThumbnailShape): void;
}
interface ThumbnailStage {
    add(layer: ThumbnailLayer): void;
    toDataURL(options: { mimeType: string; pixelRatio: number }): string;
    destroy(): void;
}
interface ThumbnailKonvaApi {
    Stage: new (options: { container: string; width: number; height: number }) => ThumbnailStage;
    Layer: new () => ThumbnailLayer;
    Path: new (attrs: Record<string, unknown>) => KonvaDrawNode;
    Shape: new (attrs: Record<string, unknown>) => KonvaDrawNode;
    Rect: new (attrs: Record<string, unknown>) => KonvaDrawNode;
    Image: new (attrs: Record<string, unknown>) => ThumbnailImageNode;
}
interface ThumbnailContext {
    Konva: ThumbnailKonvaApi;
    document: Document;
    Image: new () => HTMLImageElement;
    deviceTypes: Record<string, CatalogDefinition>;
    nodeShapeGroups: string[];
    randomUUID(): string;
    itemImageUrl(path: string): string;
}

function thumbnailErrorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
}

(function () {
    window.VRC = window.VRC || {};
    window.VRC.render = window.VRC.render || {};

    function create(record: ThumbnailRecord | null | undefined, context: ThumbnailContext): Promise<string> {
        const FULL = 100;          /* total thumbnail size, px */
        const INNER = 90;          /* drawable region inside the padding, px */

        if (!record || !Array.isArray(record.customItemParts) || !record.customItemParts.length) {
            return Promise.resolve('');
        }

        /* Per-part anchor: tables/stageFloors/boxes/rooms use UL; everything else uses CENTER (offsetX=w/2). */
        function partAnchorIsUL(part: ThumbnailPart): boolean {
            const deviceId = part.data_deviceid || '';
            const dt = context.deviceTypes[deviceId];
            if (!dt) return false;
            const pg = dt.parentGroup;
            return pg === 'tables' || pg === 'stageFloors' || pg === 'boxes' || pg === 'rooms';
        }

        /* Off-DOM Konva stage; unique id per call avoids concurrent collisions. */
        const divContainerId = 'containerCustomItemMenuImageCreate-' + context.randomUUID();
        const existing = context.document.getElementById(divContainerId);
        if (existing) existing.remove();
        const container = context.document.createElement('div');
        container.id = divContainerId;
        container.style.display = 'none';
        context.document.body.appendChild(container);

        let stage: ThumbnailStage;
        let layer: ThumbnailLayer;
        try {
            stage = new context.Konva.Stage({ container: divContainerId, width: FULL, height: FULL });
            layer = new context.Konva.Layer();
            stage.add(layer);
        } catch (e) {
            console.warn('[customItemLibrary] menuImage stage create failed:', thumbnailErrorMessage(e));
            if (container.parentNode) container.parentNode.removeChild(container);
            return Promise.resolve('');
        }

        /* pathShape stores presentation (path/scale/fill/opacity) as JSON in data_labelField; regex-parsed (not JSON.parse) since labelField may also carry free text. */
        function parsePathShapeLabel(labelField: unknown): { path: string; scaleX: number; scaleY: number; fill: string; opacity: number } {
            const out = {
                path: 'M-0.5-0.5 h1.2 l0.1 1 l-0.5 -0.4 L-0.5 0.5z',
                scaleX: 1, scaleY: 1, fill: '#D3D3D3', opacity: 0.4
            };
            if (typeof labelField !== 'string') return out;
            const pm = labelField.match(/"path"\s*:\s*"\s*([Mm][^"]*)"/);
            if (pm && pm[1]) out.path = pm[1];
            const sm = labelField.match(/"scale"\s*:\s*\[\s*([\-0-9.]+)\s*,\s*[\-0-9.]+\s*,\s*([\-0-9.]+)\s*\]/);
            if (sm) { out.scaleX = Number(sm[1]) || 1; out.scaleY = Number(sm[2]) || 1; }
            const cm = labelField.match(/"color"\s*:\s*"([^"]+)"/);
            if (cm && cm[1]) out.fill = cm[1];
            const om = labelField.match(/"opacity"\s*:\s*"?([\d.]+)"?/);
            if (om) out.opacity = parseFloat(om[1]);
            return out;
        }

        /* Build the Konva node for one part at METER scale (fit-and-center applied to the whole layer later). Resolves once rendered (Image waits for load; Rect/Path resolve immediately). */
        function addPartNodeAtMeterScale(part: ThumbnailPart): Promise<void> {
            return new Promise(function (resolveOne) {
                const deviceId = part.data_deviceid || '';
                const dt = context.deviceTypes[deviceId];
                const cx = Number(part.x) || 0;
                const cy = Number(part.y) || 0;
                const rotation = Number(part.rotation) || 0;
                const w = Number(part.width) || 0;
                const h = Number(part.height) || 0;

                /* pathShape uses Konva.Path. (x,y) is where path-(0,0) lands; scale comes from labelField JSON. */
                if (part.data_deviceid === 'pathShape') {
                    const lf = parsePathShapeLabel(part.data_labelField);
                    /* Precedence: Details picker > label-JSON > device default. */
                    const pathFill = part.data_fill || lf.fill;
                    const pathOpacity = (part.data_opacity != null)
                        ? Number(part.data_opacity)
                        : (typeof lf.opacity === 'number' ? lf.opacity : 0.4);
                    layer.add(new context.Konva.Path({
                        x: cx, y: cy,
                        data: lf.path,
                        fill: typeof pathFill === 'string' ? pathFill : lf.fill,
                        stroke: (dt && dt.stroke) || 'black',
                        strokeWidth: 1,
                        strokeScaleEnabled: false,
                        opacity: pathOpacity,
                        scale: { x: lf.scaleX, y: lf.scaleY },
                        rotation: rotation,
                    }));
                    resolveOne();
                    return;
                }

                const isUl = partAnchorIsUL(part);
                /* Style mapping replicates the canvas insertItem() branch per device-id so the thumbnail matches the canvas. */
                const nodeAttrs: Record<string, unknown> = {
                    x: cx, y: cy,
                    width: w, height: h,
                    rotation: rotation,
                    offsetX: isUl ? 0 : w / 2,
                    offsetY: isUl ? 0 : h / 2,
                };

                /* sphere and cylinder use Konva.Shape sceneFunc to draw an ellipse, matching insertTable(). Sphere uses radial gradient, cylinder flat fill. */
                if (part.data_deviceid === 'sphere' || part.data_deviceid === 'cylinder') {
                    const isSphere = part.data_deviceid === 'sphere';
                    const bodyColor = part.data_fill || 'grey';
                    /* Sphere has no device-def opacity (defaults to 0.8 in insertTable); cylinder device-def is 0.4. */
                    const deviceDefaultOpacity = isSphere ? 0.8 : (dt && typeof dt.opacity === 'number' ? dt.opacity : 0.4);
                    const shapeOpacity = (part.data_opacity != null)
                        ? Number(part.data_opacity)
                        : deviceDefaultOpacity;
                    const shapeAttrs: Record<string, unknown> = {
                        x: cx, y: cy,
                        width: w, height: h,
                        rotation: rotation,
                        stroke: (dt && dt.stroke) || 'black',
                        strokeWidth: (dt && typeof dt.strokeWidth === 'number') ? dt.strokeWidth : 1,
                        strokeScaleEnabled: false, /* see pathShape */
                        opacity: shapeOpacity,
                        sceneFunc: function (context: ThumbnailCanvasContext, shape: ThumbnailShape) {
                            const sw = shape.width();
                            const sh = shape.height();
                            context.beginPath();
                            context.ellipse(sw / 2, sh / 2, sw / 2, sh / 2, 0, 0, 2 * Math.PI);
                            if (isSphere) {
                                shape.fillRadialGradientStartPoint({ x: sw * 0.3, y: sh * 0.3 });
                                shape.fillRadialGradientStartRadius(0);
                                shape.fillRadialGradientEndPoint({ x: sw * 0.3, y: sh * 0.3 });
                                shape.fillRadialGradientEndRadius(sw);
                                shape.fillRadialGradientColorStops([0, 'white', 0.5, bodyColor, 1, bodyColor]);
                            } else {
                                shape.fill(bodyColor);
                            }
                            context.fillStrokeShape(shape);
                        },
                    };
                    layer.add(new context.Konva.Shape(shapeAttrs));
                    resolveOne();
                    return;
                }

                if (part.data_deviceid === 'box' ||
                    part.data_deviceid === 'carpet' ||
                    part.data_deviceid === 'stageFloor') {
                    nodeAttrs.fill = part.data_fill || '#FFFFFF99';
                    if (part.data_opacity != null) {
                        nodeAttrs.opacity = Number(part.data_opacity);
                    }
                    nodeAttrs.stroke = (dt && dt.stroke) || 'black';
                    nodeAttrs.strokeWidth = 1;
                    nodeAttrs.strokeScaleEnabled = false; /* see pathShape */
                    if (dt && Array.isArray(dt.dash)) {
                        nodeAttrs.dash = dt.dash.slice();
                    }
                    if (typeof part.cornerRadius === 'number') {
                        nodeAttrs.cornerRadius = part.cornerRadius;
                    } else if (Array.isArray(part.cornerRadius)) {
                        nodeAttrs.cornerRadius = part.cornerRadius;
                    }
                    layer.add(new context.Konva.Rect(nodeAttrs));
                    resolveOne();
                    return;
                }

                if (dt && dt.topImage) {
                    /* Create Image node FIRST so it participates in getClientRect(); bitmap attaches later in onload. */
                    const imageNode = new context.Konva.Image(Object.assign({ image: null }, nodeAttrs));
                    layer.add(imageNode);
                    const imgObj = new context.Image();
                    imgObj.onload = function () {
                        imageNode.image(imgObj);
                        layer.batchDraw();
                        resolveOne();
                    };
                    imgObj.onerror = function () {
                        /* Keep an empty outline when the asset is missing so thumbnail generation completes. */
                        imageNode.stroke('#888888');
                        imageNode.strokeWidth(1);
                        imageNode.strokeScaleEnabled(false);
                        imageNode.fill('#dddddd');
                        layer.batchDraw();
                        resolveOne();
                    };
                    imgObj.src = context.itemImageUrl(dt.topImage);
                    return;
                }

                /* Fallback: rect with best-effort fill (honors data_fill/data_opacity). */
                nodeAttrs.fill = part.data_fill || '#cccccc';
                if (part.data_opacity != null) {
                    nodeAttrs.opacity = Number(part.data_opacity);
                }
                nodeAttrs.stroke = (dt && dt.stroke) || '#666666';
                nodeAttrs.strokeWidth = 1;
                nodeAttrs.strokeScaleEnabled = false;
                layer.add(new context.Konva.Rect(nodeAttrs));
                resolveOne();
            });
        }

        /* Sort parts to match the supplied canvas shape-group order; unknown parentGroups sort to the end. */
        const groupZOrder = context.nodeShapeGroups;
        function partZIndex(part: ThumbnailPart): number {
            const deviceId = part.data_deviceid || '';
            const dt = context.deviceTypes[deviceId];
            if (!dt || !dt.parentGroup) return groupZOrder.length;
            const idx = groupZOrder.indexOf(dt.parentGroup);
            return idx >= 0 ? idx : groupZOrder.length;
        }
        const orderedParts = record.customItemParts
            .map((part, originalIdx) => ({ part: part, idx: originalIdx, z: partZIndex(part) }))
            .sort((a, b) => (a.z - b.z) || (a.idx - b.idx))
            .map(entry => entry.part);

        /* Pass 1: synchronously create every node at meter scale (image loads continue in background). */
        const partPromises = orderedParts.map(addPartNodeAtMeterScale);

        /* Pass 2: measure layer bbox in meters and apply layer-wide fit-and-center transform (skipStroke:true so placeholder stroke doesn't poison bbox). */
        let bbox = layer.getClientRect({ skipTransform: false, skipStroke: true });
        if (!bbox || !isFinite(bbox.width) || !isFinite(bbox.height) ||
            bbox.width <= 0 || bbox.height <= 0) {
            bbox = {
                x: 0, y: 0,
                width: Number(record.width) || 1,
                height: Number(record.height) || 1
            };
        }
        const scaleFactor = INNER / Math.max(bbox.width, bbox.height);
        const drawW = bbox.width * scaleFactor;
        const drawH = bbox.height * scaleFactor;
        const offsetX = (FULL - drawW) / 2;
        const offsetY = (FULL - drawH) / 2;
        layer.scale({ x: scaleFactor, y: scaleFactor });
        layer.position({
            x: offsetX - bbox.x * scaleFactor,
            y: offsetY - bbox.y * scaleFactor,
        });

        return Promise.all(partPromises).then(function () {
            layer.draw();
            /* PNG (alpha) + pixelRatio:1 (avoid devicePixelRatio inflation on Retina). */
            let dataUrl;
            try {
                dataUrl = stage.toDataURL({ mimeType: 'image/png', pixelRatio: 1 });
            } catch (e) {
                console.warn('[customItemLibrary] toDataURL failed:', thumbnailErrorMessage(e));
                dataUrl = '';
            }
            try { stage.destroy(); } catch (_) { /* best-effort */ }
            if (container.parentNode) container.parentNode.removeChild(container);
            return dataUrl;
        }).catch(function (e) {
            console.warn('[customItemLibrary] menuImage render failed:', thumbnailErrorMessage(e));
            try { stage.destroy(); } catch (_) { /* best-effort */ }
            if (container.parentNode) container.parentNode.removeChild(container);
            return '';
        });
    }

    window.VRC.render.customItemThumbnail = {
        create: create,
    };
})();
