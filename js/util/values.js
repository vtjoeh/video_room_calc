/* Shared value comparison and numeric helpers. */

function isNumeric(value) {
    return !(typeof value === 'string' && value.trim() === '') && Number.isFinite(Number(value));
}

/*
    Rounds the number.  Default is to one-hundredth place, -2.  It drops trailing zeros if needed, unlike .toFixed()
*/
function round(inNumber, place = -2) {
    let factor = 10 ** (-1 * place);
    return Math.round(inNumber * factor) / factor;
}

/* Custom deep comparison of objects */
function areObjectsEqual(obj1, obj2) {
    // Check if both are objects and not null
    if (typeof obj1 !== 'object' || obj1 === null ||
        typeof obj2 !== 'object' || obj2 === null) {
        return obj1 === obj2; // Compare primitives directly
    }

    const keys1 = Object.keys(obj1);
    const keys2 = Object.keys(obj2);

    if (keys1.length !== keys2.length) {
        return false;
    }

    for (const key of keys1) {
        if (!keys2.includes(key) || !areObjectsEqual(obj1[key], obj2[key])) {
            return false;
        }
    }

    return true;
}

function isObjectEmpty(obj) {
    if (obj === null || typeof obj !== 'object') {
        return false;
    }
    return Object.keys(obj).length === 0;
}
