/* Shared value guards, comparison and numeric helpers. */

function isRecord(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isNumeric(value: unknown): boolean {
    return !(typeof value === 'string' && value.trim() === '') && Number.isFinite(Number(value));
}

/*
    Rounds the number.  Default is to one-hundredth place, -2.  It drops trailing zeros if needed, unlike .toFixed()
*/
function round(inNumber: number, place = -2): number {
    let factor = 10 ** (-1 * place);
    return Math.round(inNumber * factor) / factor;
}

/* Custom deep comparison of objects */
function areObjectsEqual(obj1: unknown, obj2: unknown): boolean {
    // Check if both are objects and not null
    if (typeof obj1 !== 'object' || obj1 === null ||
        typeof obj2 !== 'object' || obj2 === null) {
        return obj1 === obj2; // Compare primitives directly
    }

    const record1 = obj1 as Record<string, unknown>;
    const record2 = obj2 as Record<string, unknown>;
    const keys1 = Object.keys(record1);
    const keys2 = Object.keys(record2);

    if (keys1.length !== keys2.length) {
        return false;
    }

    for (const key of keys1) {
        if (!keys2.includes(key) || !areObjectsEqual(record1[key], record2[key])) {
            return false;
        }
    }

    return true;
}

function isObjectEmpty(obj: unknown): boolean {
    if (obj === null || typeof obj !== 'object') {
        return false;
    }
    return Object.keys(obj).length === 0;
}
