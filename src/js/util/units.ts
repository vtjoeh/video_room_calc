/* Unit conversion helpers: convertToUnit, convertToMeters, convertMetersFeet.
 *
 * Extracted from roomCalc.js (Phase 2, notes/TECH_NOTES.md). Attached to
 * window.VRC.util.<name>; roomCalc.js aliases them back as top-level consts.
 * Loaded BEFORE roomCalc.js (see <script> order in RoomCalculator.html).
 * Cross-script refs (unit, activeRoom*, round, drawRoom, etc.) resolve lazily
 * at call time in the shared classic-script scope. IIFE scopes the local
 * `util` alias. See notes/COMMENT_NOTES.md "Unit conversion helpers".
 */

window.VRC = window.VRC || {};
window.VRC.util = window.VRC.util || {};

(function () {
    const util = window.VRC.util;

    const ceilingGridFields = ['data_firstGridWidth', 'data_firstGridLength', 'data_gridWidth', 'data_gridLength'];
    const itemMeasurementFields = ['data_radius2', ...ceilingGridFields];
    const windowOpeningFields = ['distFromLeft', 'width', 'height', 'baseZ'];

    function getFormControl(id: string): HTMLInputElement | HTMLSelectElement {
        const element = document.getElementById(id);
        if (element instanceof HTMLInputElement || element instanceof HTMLSelectElement) return element;
        throw new Error(`Expected a form control with id "${id}".`);
    }

    function getInput(id: string): HTMLInputElement {
        const element = document.getElementById(id);
        if (element instanceof HTMLInputElement) return element;
        throw new Error(`Expected an input with id "${id}".`);
    }

    function scaleFields(
        record: Record<string, unknown>,
        fields: readonly string[],
        ratio: number,
        { coerce, round: roundValue }: ItemMeasurementOptions,
    ): void {
        for (const field of fields) {
            if (coerce && !(field in record)) continue;
            const value = record[field];
            if (coerce ? Number.isNaN(Number(value)) : typeof value !== 'number') continue;

            const scaled = Number(value) * ratio;
            record[field] = roundValue ? roundValue(scaled) : scaled;
        }
    }

    function scaleWindowOpenings(item: Record<string, unknown>, ratio: number, options: ItemMeasurementOptions): void {
        if (!Array.isArray(item.data_customWindows)) return;
        item.data_customWindows.forEach((opening: unknown) => {
            if (typeof opening === 'object' && opening !== null) {
                scaleFields(opening as Record<string, unknown>, windowOpeningFields, ratio, options);
            }
        });
    }

    util.itemMeasurements = {
        scale(item: Record<string, unknown>, ratio: number, options: ItemMeasurementOptions) {
            scaleFields(item, itemMeasurementFields, ratio, options);
            scaleWindowOpenings(item, ratio, options);
        },
        scaleCeilingGrid(item: PlacedItemRecord, ratio: number, options: ItemMeasurementOptions) {
            scaleFields(item, ceilingGridFields, ratio, options);
        },
        scaleWindowOpenings,
    };

    /* On inputs.  Changes 5 ft 6 in to 5.5 ft.  Or 1 m to 3.28 ft. Or 10' 6" to 10.5. */
    util.convertToUnit = function convertToUnit(input: string): number {

        input = input.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"'); // replace fancy quotes for iPhone

        let measurement: number;

        let regex = /(?<negative>-)?\s*((?<meter>[0-9.]*)\s*m)?\s*((?<cm>[0-9.]*)\s*c)?\s*((?<feet>[0-9.]*)\s*(ft\.?|'|feet|foot))?\s*((?<inch>[0-9.]*)\s*(i|"))?\s*(?<value>[0-9.]*)?/gmi;
        const match = regex.exec(input);
        const groups = match?.groups ?? {};
        const { negative, meter: rawMeter, cm: rawCentimeters, feet: rawFeet, inch: rawInches, value: rawValue } = groups;
        let meter = Number(rawMeter);
        let cm = Number(rawCentimeters);
        let feet = Number(rawFeet);
        let inch = Number(rawInches);
        let value = Number(rawValue);

        if (isNaN(meter)) {
            meter = 0;
        }

        if (isNaN(cm)) {
            cm = 0;
        }

        if (isNaN(feet)) {
            feet = 0;
        }

        if (isNaN(inch)) {
            inch = 0;
        }

        if (isNaN(value)) {
            value = 0;
        }

        if (unit == 'feet') {
            measurement = meter * 3.2808 + cm * 3.2808 / 100 + feet + inch / 12 + value;
        }
        else { // unit == meters
            measurement = meter + cm / 100 + feet / 3.2808 + inch / 12 / 3.2808 + value;
        }

        if (negative == '-') {
            measurement = measurement * -1;
        }

        return Math.round(measurement * 100) / 100;
    };


    /* Normalize a roomObj clone to meters for Workspace Designer export. */
    util.convertToMeters = function convertToMeters(roomObj2: RoomObject): MeterRoomDraft {

        const roomObjTemp: MeterRoomDraft = { name: roomObj2.name, room: {}, items: [] };

        let roomX;
        let roomY;

        let ratio = 1;

        if (roomObj2.unit === 'feet') {
            ratio = 1 / 3.28084;
        }






        roomX = ratio * (activeRoomX - (Number(roomObj2.room.roomWidth) - Number(activeRoomWidth)) / 2);
        roomY = ratio * (activeRoomY - (Number(roomObj2.room.roomLength) - Number(activeRoomLength)) / 2);


        roomObjTemp.room.roomWidth = Number(roomObj2.room.roomWidth) * ratio;
        roomObjTemp.room.roomLength = Number(roomObj2.room.roomLength) * ratio;

        roomObjTemp.activeRoomLength = Number(activeRoomLength) * ratio;
        roomObjTemp.activeRoomWidth = Number(activeRoomWidth) * ratio;
        roomObjTemp.activeRoomX = roomX;
        roomObjTemp.activeRoomY = roomY;

        if (roomObj2.room.roomHeight) {
            roomObjTemp.room.roomHeight = Number(roomObj2.room.roomHeight) * ratio;
        } else {
            roomObjTemp.room.roomHeight = 2.5;
        }

        if (roomObj2.backgroundImage) {
            const backgroundImage = roomObj2.backgroundImage;
            roomObjTemp.backgroundImage = {
                x: Number(backgroundImage.x) * ratio,
                y: Number(backgroundImage.y) * ratio,
                width: Number(backgroundImage.width) * ratio,
                height: Number(backgroundImage.height) * ratio,
                rotation: backgroundImage.rotation,
                name: backgroundImage.name,
                opacity: backgroundImage.opacity,
            };
        }

        (roomObj2.items || []).forEach((item: PlacedItemRecord) => {
            const isItemOnStage = !itemsOffStageId?.includes(item.id);

            if (isActiveRoomPart && typeof item.data_deviceid === 'string' && isRoomPart(item.data_deviceid)) return; /* roomParts never export from inside a room */

            if (!isItemOnStage) return; /* only export items on stage (normal) or intersecting the active roomPart (Room mode) */

            if ('x' in item) {
                item.x = (Number(item.x) * ratio) - roomX;
            }

            if ('y' in item) {
                item.y = (Number(item.y) * ratio) - roomY;
            }

            if ('width' in item) {
                item.width = Number(item.width) * ratio;
            }

            if ('height' in item) {
                item.height = Number(item.height) * ratio;
            }

            if ('radius' in item) {
                item.radius = Number(item.radius) * ratio;
            }

            if ('data_zPosition' in item) {
                item.data_zPosition = round(Number(item.data_zPosition) * ratio);
            }

            if ('data_vHeight' in item) {
                item.data_vHeight = round(Number(item.data_vHeight) * ratio);
            }

            if ('data_roomHeight' in item && !Number.isNaN(Number(item.data_roomHeight))) {
                item.data_roomHeight = round(Number(item.data_roomHeight) * ratio);
            }

            util.itemMeasurements.scale(item, ratio, { coerce: true, round: null });

            if ('tblRectRadius' in item) {
                item.tblRectRadius = round(Number(item.tblRectRadius) * ratio);
            }

            if ('data_trapNarrowWidth' in item) {
                item.data_trapNarrowWidth = round(Number(item.data_trapNarrowWidth) * ratio);
            }

            if ('data_chairSpacing' in item && !Number.isNaN(Number(item.data_chairSpacing))) {
                item.data_chairSpacing = round(Number(item.data_chairSpacing) * ratio);
            }

            if ('tblRectRadiusRight' in item) {
                item.tblRectRadiusRight = round(Number(item.tblRectRadiusRight) * ratio);
            }

            if (isItemOnStage) {
                item.data_isItemOnStage = true;
            } else {
                item.data_isItemOnStage = false;
            }

            roomObjTemp.items.push(item);
        });

        return roomObjTemp;

    };


    util.convertMetersFeet = function convertMetersFeet(isDrawRoom: string, newUnit: RoomUnit | null = null): void {

        wallBuilderOn(false);
        polyBuilderOn(false);

        if (newUnit === null) {
            const selectedUnit = getFormControl('drpMetersFeet').value;
            if (selectedUnit !== 'feet' && selectedUnit !== 'meters') {
                throw new Error(`Unsupported room unit "${selectedUnit}".`);
            }
            roomObj.unit = selectedUnit;
            zoomInOut('reset');
        } else {
            roomObj.unit = newUnit;
        }

        if (getInput('snapIncrementCheckBox').checked = true) {  /* Snap center to increment feature messes with converting between meters, feet.  Turn it off. */
            getInput('snapIncrementCheckBox').checked = false;
            getFormControl('snapToIncrement').disabled = true;
            setItemForLocalStorage('snapIncrementCheckBox', 'false');
        }

        let defaultUnit = localStorage.getItem('defaultUnit');
        if (!(defaultUnit === 'none')) {
            setItemForLocalStorage('defaultUnit', roomObj.unit);
        }

        updateFeetMetersToggleBtn();


        let ratio = 3.28084 /* Feet / meter */
        if (roomObj.unit === 'feet') {
            /*  feet is default */
        } else {
            ratio = 1 / ratio;
        };

        function updateTextBox(id: string): void {
            getFormControl(id).value = (getNumberValue(id) * ratio).toFixed(2);

        }

        updateTextBox('tableWidth');
        updateTextBox('frntWallToTv');
        updateTextBox('tableLength');
        updateTextBox('distDisplayToTable');
        updateTextBox('onePersonCrop');
        updateTextBox('twoPersonCrop');

        roomObj.room.roomWidth = Number(roomObj.room.roomWidth) * ratio;
        roomObj.room.roomLength = Number(roomObj.room.roomLength) * ratio;
        if ('roomHeight' in roomObj.room) {
            roomObj.room.roomHeight = Number(roomObj.room.roomHeight) * ratio;
        }
        roomObj.room.tableWidth = Number(roomObj.room.tableWidth) * ratio;
        roomObj.room.frntWallToTv = Number(roomObj.room.frntWallToTv) * ratio;
        roomObj.room.tableLength = Number(roomObj.room.tableLength) * ratio;
        roomObj.room.distDisplayToTable = Number(roomObj.room.distDisplayToTable) * ratio;
        roomObj.room.onePersonCrop = Number(roomObj.room.onePersonCrop) * ratio;
        roomObj.room.twoPersonCrop = Number(roomObj.room.twoPersonCrop) * ratio;

        if (roomObj.backgroundImage) {

            roomObj.backgroundImage.x = Number(roomObj.backgroundImage.x) * ratio;
            roomObj.backgroundImage.y = Number(roomObj.backgroundImage.y) * ratio;
            roomObj.backgroundImage.width = Number(roomObj.backgroundImage.width) * ratio;
            roomObj.backgroundImage.height = Number(roomObj.backgroundImage.height) * ratio;
        }

        roomObj.items.forEach((item, i) => {
            roomObj.items[i] = convertItemUnitBasedOnRatio(item, ratio);
        });

        /* Groups store geometry in unit-space and must scale with items, else the rect drifts from members on redraw (see notes/COMMENT_NOTES.md). */
        if (Array.isArray(roomObj.groups) && roomObj.groups.length) {
            for (const i in roomObj.groups) {
                roomObj.groups[i] = convertItemUnitBasedOnRatio(roomObj.groups[i], ratio);
            }
        }

        /* Same unit-space scaling for CustomItems as Groups. */
        if (Array.isArray(roomObj.customItems) && roomObj.customItems.length) {
            for (const i in roomObj.customItems) {
                roomObj.customItems[i] = convertItemUnitBasedOnRatio(roomObj.customItems[i], ratio);
            }
        }

        if (isDrawRoom != 'noDraw') {
            drawRoom(true);
        }




    };
})();
