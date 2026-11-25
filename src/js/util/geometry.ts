/* Shared geometry helpers. */

interface GeometryPoint {
    x: number;
    y: number;
}

interface GeometryBounds {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
}

/**
 * Helper function to determine whether there is an intersection between the two polygons described
 * by the lists of vertices. Uses the   .
 *
 * @param {Array} a - An array of connected points [{x:, y:}, {x:, y:},...] that form a closed polygon
 * @param {Array} b - An array of connected points [{x:, y:}, {x:, y:},...] that form a closed polygon
 * @return {boolean} - True if there is any intersection between the 2 polygons, false otherwise
 */
function doPolygonsIntersect(a: GeometryPoint[], b: GeometryPoint[]): boolean {
    const polygons = [a, b];
    let minA, maxA, projected, minB, maxB;

    for (let i = 0; i < polygons.length; i++) {
        const polygon = polygons[i];

        for (let i1 = 0; i1 < polygon.length; i1++) {
            const i2 = (i1 + 1) % polygon.length;
            const p1 = polygon[i1];
            const p2 = polygon[i2];

            const normal = { x: p2.y - p1.y, y: p1.x - p2.x };

            minA = maxA = undefined;
            for (let j = 0; j < a.length; j++) {
                projected = normal.x * a[j].x + normal.y * a[j].y;
                if (typeof minA === 'undefined' || projected < minA) {
                    minA = projected;
                }
                if (typeof maxA === 'undefined' || projected > maxA) {
                    maxA = projected;
                }
            }

            minB = maxB = undefined;
            for (let j = 0; j < b.length; j++) {
                projected = normal.x * b[j].x + normal.y * b[j].y;
                if (typeof minB === 'undefined' || projected < minB) {
                    minB = projected;
                }
                if (typeof maxB === 'undefined' || projected > maxB) {
                    maxB = projected;
                }
            }

            if (maxA !== undefined && minB !== undefined && maxB !== undefined && minA !== undefined
                && (maxA < minB || maxB < minA)) {
                return false;
            }
        }
    }
    return true;
}

/**
 * Determines if two polygons intersect
 * @param {Array<{x: number, y: number}>} polygon1 - First polygon (can be concave)
 * @param {Array<{x: number, y: number}>} polygon2 - Second polygon (convex)
 * @returns {boolean} - True if polygons intersect, false otherwise
 */
function doPolygonsIntersect2(polygon1: GeometryPoint[], polygon2: GeometryPoint[]): boolean {
    // Early validation
    if (!polygon1 || !polygon2 || polygon1.length < 3 || polygon2.length < 3) {
        return false;
    }

    // Method 1: Bounding Box Check (fastest preliminary test)
    if (!boundingBoxesIntersect(polygon1, polygon2)) {
        return false;
    }

    // Method 2: Check if any vertex of one polygon is inside the other
    if (isPointInPolygon(polygon1[0], polygon2) || isPointInPolygon(polygon2[0], polygon1)) {
        return true;
    }

    // Method 3: Check if any edges intersect (Separating Axis Theorem optimization)
    if (doEdgesIntersect(polygon1, polygon2)) {
        return true;
    }

    return false;
}

/**
 * Method 1: Check if bounding boxes intersect (O(n) complexity)
 */
function boundingBoxesIntersect(polygon1: GeometryPoint[], polygon2: GeometryPoint[]): boolean {
    const bbox1 = getBoundingBox(polygon1);
    const bbox2 = getBoundingBox(polygon2);

    return !(bbox1.maxX < bbox2.minX ||
        bbox1.minX > bbox2.maxX ||
        bbox1.maxY < bbox2.minY ||
        bbox1.minY > bbox2.maxY);
}

function getBoundingBox(polygon: GeometryPoint[]): GeometryBounds {
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;

    for (const point of polygon) {
        minX = Math.min(minX, point.x);
        maxX = Math.max(maxX, point.x);
        minY = Math.min(minY, point.y);
        maxY = Math.max(maxY, point.y);
    }

    return { minX, maxX, minY, maxY };
}

/**
 * Method 3: Check if any edges of the two polygons intersect
 */
function doEdgesIntersect(polygon1: GeometryPoint[], polygon2: GeometryPoint[]): boolean {
    const n1 = polygon1.length;
    const n2 = polygon2.length;

    // Check all edge pairs
    for (let i = 0; i < n1; i++) {
        const p1 = polygon1[i];
        const p2 = polygon1[(i + 1) % n1];

        for (let j = 0; j < n2; j++) {
            const p3 = polygon2[j];
            const p4 = polygon2[(j + 1) % n2];

            if (lineSegmentsIntersect(p1, p2, p3, p4)) {
                return true;
            }
        }
    }

    return false;
}

/**
 * Check if two line segments intersect using cross product method
 */
function lineSegmentsIntersect(p1: GeometryPoint, p2: GeometryPoint, p3: GeometryPoint, p4: GeometryPoint): boolean {
    const d1 = direction(p3, p4, p1);
    const d2 = direction(p3, p4, p2);
    const d3 = direction(p1, p2, p3);
    const d4 = direction(p1, p2, p4);

    if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
        ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) {
        return true;
    }

    // Check for collinear cases
    if (d1 === 0 && onSegment(p3, p4, p1)) return true;
    if (d2 === 0 && onSegment(p3, p4, p2)) return true;
    if (d3 === 0 && onSegment(p1, p2, p3)) return true;
    if (d4 === 0 && onSegment(p1, p2, p4)) return true;

    return false;
}

/**
 * Calculate direction using cross product
 */
function direction(p1: GeometryPoint, p2: GeometryPoint, p3: GeometryPoint): number {
    return (p3.x - p1.x) * (p2.y - p1.y) - (p2.x - p1.x) * (p3.y - p1.y);
}

/**
 * Check if point p lies on segment (p1, p2)
 */
function onSegment(p1: GeometryPoint, p2: GeometryPoint, p: GeometryPoint): boolean {
    return Math.min(p1.x, p2.x) <= p.x && p.x <= Math.max(p1.x, p2.x) &&
        Math.min(p1.y, p2.y) <= p.y && p.y <= Math.max(p1.y, p2.y);
}

/* Don't let degrees be greater than 360 or less than -360 */
function normalizeDegree(degree: number | string): number {
    degree = Number(degree);
    while (degree > 359) {
        degree = degree - 360;
    }

    while (degree < -359) {
        degree = degree + 360;
    }
    return degree;
}

/* Rotate a point x, y around origin x,y a certain amount of degrees */
function rotatePointAroundOrigin(pointX: number, pointY: number, originX: number, originY: number, angleInDegrees: number): GeometryPoint {

    const angleInRadians = angleInDegrees * Math.PI / 180;
    const cosTheta = Math.cos(angleInRadians);
    const sinTheta = Math.sin(angleInRadians);

    const translatedX = pointX - originX;
    const translatedY = pointY - originY;

    const rotatedX = translatedX * cosTheta - translatedY * sinTheta;
    const rotatedY = translatedX * sinTheta + translatedY * cosTheta;

    const finalX = rotatedX + originX;
    const finalY = rotatedY + originY;

    return { x: finalX, y: finalY };
}

function isPointInPolygon(pt: GeometryPoint, poly: GeometryPoint[]): boolean {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const a = poly[i], b = poly[j];
        if ((a.y > pt.y) !== (b.y > pt.y)
            && pt.x < (b.x - a.x) * (pt.y - a.y) / (b.y - a.y) + a.x) {
            inside = !inside;
        }
    }
    return inside;
}
