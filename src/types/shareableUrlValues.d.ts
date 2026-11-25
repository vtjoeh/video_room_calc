interface CustomWindowUrlRecord {
    id: string;
    type: 'doorFrame' | 'windowFrame' | 'window';
    distFromLeft: number;
    width: number;
    height: number;
    baseZ: number;
    data_fill?: string;
    data_opacity?: number;
}

interface VrcShareableUrlValuesApi {
    parsePoints(itemPoints: string): number[];
    encodeRoomPartWallsDigits(item: Record<string, unknown>): string;
    decodeRoomPartWallsDigits(value: unknown, newItem: Record<string, unknown>): void;
    hexToUrlRgb(hex: unknown): string;
    urlRgbToHex(rgb9: unknown): string;
    encodeCustomWindowsCompact(windows: unknown): string;
    decodeCustomWindowsToken(raw: unknown, randomUUID: () => string): unknown[];
}
