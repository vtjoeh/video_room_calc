/* Equipment inventory by room and CSV export. */

type InventoryColorOption = string | Record<string, string>;

interface InventoryRoomPart {
    name: string;
    area: number;
    polygon: GeometryPoint[];
    edgePolygon: GeometryPoint[];
}

interface InventoryCsvRow {
    device: string;
    label: string;
    color: string;
    qty: number;
    note: string;
}

/* Inventory CSV export: Save dialog → Download File dropdown → "Export Inventory CSV". Two modes chosen in #dialogInventoryCsv: Cisco devices only (videoDevices/microphones minus laptop/keyboard, plus the shareCable* and codec/switch families) or Cisco devices + any item with a non-empty label. wdText/vrcText are never inventoried (annotations, not equipment) even when labeled. Color falls back to the device's default (first colors: entry) when no explicit pick is stored. codec* rows carry a "Requires an external camera" note in the Notes column (per-room rows and the Total section). When Room Parts exist, devices are assigned to the smallest-area part they overlap (same doPolygonsIntersect2 + roomPartItemMarginUnits containment the Room Part off-stage check uses — 0.03 m inside the outline, isRoomPartEdgeDevice devices 0.13 m outside), with an Unassigned group and a Total section. */
function openInventoryCsvDialog() {
    const dlg = document.getElementById('dialogInventoryCsv');
    if (!(dlg instanceof HTMLDialogElement)) {
        alertDialog('Export Inventory CSV',
            'The "Export Inventory CSV" dialog is unavailable in this build. Please refresh the page.');
        return;
    }
    dlg.showModal();
}

/* Also the always-label predicate in insertShapeItem() — laptop/keyboard ride the microphones bucket but are not Cisco devices. The shareCable* family (USB-C / HDMI / Multi-Head) plus the codec / switch devices (cable-map codecs, Catalyst switches) ride the chairs bucket but ARE Cisco hardware. */
function isCiscoInventoryDevice(deviceId: string): boolean {
    const deviceType = allDeviceTypes[deviceId];
    if (!deviceType || deviceId === 'laptop' || deviceId === 'keyboard') return false;
    if (deviceId.startsWith('shareCable') || deviceId.startsWith('codec') || deviceId.startsWith('switch')) return true;
    return deviceType.parentGroup === 'videoDevices' || deviceType.parentGroup === 'microphones';
}

/* Label text with `{...}` metadata tokens stripped, like on-canvas addLabel(). */
function inventoryLabelText(item: PlacedItemRecord | null | undefined): string {
    return String((item && item.data_labelField) || '').replace(/{.*?}/g, '').trim();
}

/* Resolves a device-def `colors:`/`roles:`/`mounts:` array entry (each entry shaped
 * `{key: 'Label'}`) against an item's `{value, index}` selection, e.g. deviceType.colors[1]
 * = {dark: 'Carbon Black'}, data_color = {value:'dark', index:1} -> 'Carbon Black'. Falls
 * back to a key search if the index is stale (defensive; index should always agree with value). */
function inventoryOptionLabel(list: InventoryColorOption[] | null | undefined, selection: unknown): string {
    if (!Array.isArray(list) || !isRecord(selection) || typeof selection.value !== 'string' || !selection.value) return '';
    const selectedValue = selection.value;
    const selectedIndex = selection.index;
    const indexedEntry = Number.isInteger(selectedIndex) ? list[selectedIndex as number] : undefined;
    const entry = indexedEntry && typeof indexedEntry !== 'string' && selectedValue in indexedEntry
        ? indexedEntry
        : list.find(option => typeof option !== 'string' && selectedValue in option);
    if (!entry) return '';
    return typeof entry === 'string' ? (entry === selectedValue ? entry : '') : entry[selectedValue] || '';
}

function inventoryColorText(item: PlacedItemRecord, deviceType: CatalogDefinition | undefined): string {
    const picked = inventoryOptionLabel(deviceType && deviceType.colors, item && item.data_color);
    if (picked) return picked;
    /* No stored pick (data_color is only written on an explicit Update Item): the device
     * ships in its first colors: entry, so report that default instead of a blank. */
    const list = deviceType && deviceType.colors;
    if (Array.isArray(list) && list.length) {
        const first = list[0];
        return typeof first === 'string' ? first : (Object.values(first)[0] || '');
    }
    return '';
}

function polygonAreaShoelace(points: GeometryPoint[]): number {
    let area = 0;
    for (let i = 0; i < points.length; i++) {
        const a = points[i], b = points[(i + 1) % points.length];
        area += a.x * b.y - b.x * a.y;
    }
    return Math.abs(area) / 2;
}

/* Room Part polygons (room units) with the item-membership margins pre-applied (polygon for normal items, edgePolygon for the outline-hugging devices in isRoomPartEdgeDevice), sorted smallest area first so a device in a nested part lands in the inner room. */
function getInventoryRoomParts(): InventoryRoomPart[] {
    const margin = roomPartItemMarginUnits();
    const edgeMargin = roomPartItemMarginUnits('wallStd');
    const parts: InventoryRoomPart[] = [];
    let unnamedCount = 0;

    roomObj.items.forEach(item => {
        if (!item || typeof item.data_deviceid !== 'string' || !isRoomPart(item.data_deviceid)) return;

        let polygon = null;
        const node = stage.findOne('#' + item.id);
        if (node) {
            const bounds = getBoundingBoxInUnit(node);
            if (bounds && Array.isArray(bounds.corners)) polygon = bounds.corners;
        }
        if (!polygon) polygon = findFourCorners(item);
        if (!polygon || polygon.length < 3) return;

        let area;
        if (item.data_deviceid === 'polyRoom') {
            area = polygonAreaShoelace(polygon);
        } else {
            area = (Number(item.width) || 0) * (Number(item.height) || 0);
        }

        parts.push({
            name: inventoryLabelText(item) || ('Unnamed Rm ' + (++unnamedCount)),
            area: area,
            polygon: expandPolygonByMargin(polygon, margin),
            edgePolygon: expandPolygonByMargin(polygon, edgeMargin)
        });
    });

    parts.sort((a, b) => a.area - b.area);
    return parts;
}

function exportInventoryCsv(includeLabeledItems: boolean): void {
    closeAllDialogModals();
    canvasToJson();

    const roomParts = getInventoryRoomParts();
    const hasRoomParts = roomParts.length > 0;

    const SEP = '\u0001';
    const groups = new Map<string, Map<string, InventoryCsvRow>>();
    const groupOrder = roomParts.map(p => p.name).filter((n, i, arr) => arr.indexOf(n) === i);
    let itemCount = 0;

    roomObj.items.forEach(item => {
        const deviceId = item && item.data_deviceid;
        if (!deviceId || isRoomPart(deviceId)) return;
        /* wdText/vrcText labels are annotations, not equipment — never inventory them. */
        if (isTextItem(deviceId)) return;

        const label = inventoryLabelText(item);
        if (!isCiscoInventoryDevice(deviceId) && !(includeLabeledItems && label)) return;

        const deviceType = allDeviceTypes[deviceId];
        /* Menu-convention markers (leading _ = internal, trailing * = non-WD-supported) stay out of the inventory. */
        const device = String(item.name || (deviceType && deviceType.name) || deviceId)
            .replace(/^_+/, '').replace(/\*+$/, '');
        const color = inventoryColorText(item, deviceType);

        let partName = '';
        if (hasRoomParts) {
            partName = 'Unassigned';
            const corners = findFourCorners(item);
            const isEdgeDevice = isRoomPartEdgeDevice(deviceId);
            for (const part of roomParts) {
                if (doPolygonsIntersect2(isEdgeDevice ? part.edgePolygon : part.polygon, corners)) {
                    partName = part.name;
                    break;
                }
            }
        }

        /* Codecs ship without a camera — flag it per room (the Total section stays note-free). */
        const note = deviceId.startsWith('codec') ? 'Requires an external camera' : '';

        if (!groups.has(partName)) groups.set(partName, new Map());
        const rows = groups.get(partName);
        if (!rows) return;
        const key = device + SEP + label + SEP + color;
        const row: InventoryCsvRow = rows.get(key) || { device, label, color, qty: 0, note };
        row.qty++;
        rows.set(key, row);
        itemCount++;
    });

    if (itemCount === 0) {
        alertDialog('Export Inventory CSV',
            includeLabeledItems
                ? 'No Cisco devices or labeled items found to export.'
                : 'No Cisco devices found to export.');
        return;
    }

    const csvField = (v: unknown): string => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const rowSort = (a: InventoryCsvRow, b: InventoryCsvRow) => a.device.localeCompare(b.device) || a.label.localeCompare(b.label)
        || a.color.localeCompare(b.color);

    const tzoffset = (new Date()).getTimezoneOffset() * 60000;
    const localDate = (new Date(Date.now() - tzoffset)).toISOString().slice(0, 10);

    const lines: string[] = [];
    lines.push(csvField(roomObj.name || '') + ',' + csvField('Exported: ' + localDate));
    lines.push('');

    if (!hasRoomParts) {
        lines.push(['Device', 'Item Label', 'Color', 'Quantity', 'Notes'].map(csvField).join(','));
        const rows = Array.from((groups.get('') || new Map<string, InventoryCsvRow>()).values()).sort(rowSort);
        rows.forEach(r => lines.push([r.device, r.label, r.color, r.qty, r.note].map(csvField).join(',')));
    } else {
        lines.push(['Room Part Name', 'Device', 'Item Label', 'Color', 'Quantity', 'Notes'].map(csvField).join(','));

        if (groups.has('Unassigned')) groupOrder.push('Unassigned');

        const totals = new Map<string, InventoryCsvRow>();
        groupOrder.forEach(partName => {
            const rows = groups.get(partName);
            if (!rows) return;
            Array.from(rows.values()).sort(rowSort).forEach(r => {
                lines.push([partName, r.device, r.label, r.color, r.qty, r.note].map(csvField).join(','));
                const key = r.device + SEP + r.label + SEP + r.color;
            const total: InventoryCsvRow = totals.get(key) || { device: r.device, label: r.label, color: r.color, qty: 0, note: r.note };
                total.qty += r.qty;
                totals.set(key, total);
            });
        });

        lines.push('');
        Array.from(totals.values()).sort(rowSort).forEach(r => {
            lines.push(['Total', r.device, r.label, r.color, r.qty, r.note].map(csvField).join(','));
        });
    }

    let tzIsoTime = (new Date(Date.now() - tzoffset)).toISOString().slice(0, -1);
    tzIsoTime = tzIsoTime.replaceAll(/:/g, '');
    let baseName = ((roomObj.name || 'VideoRoomCalc') + '').replace(/[/\\?%*:|"<>]/g, '-').trim();
    if (!baseName) baseName = 'VideoRoomCalc';

    const blob = new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${baseName}_inventory_${tzIsoTime}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
}
