/* tslint:disable */
/* eslint-disable */

export class Raster {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Unpremultiplied RGBA8 (the raster is consumed).
     */
    into_rgba(): Uint8Array;
    height: number;
    width: number;
}

/**
 * True when the SVG has text and no font has been registered yet.
 */
export function needs_fonts(svg: Uint8Array | number[]): boolean;

/**
 * Registers a TrueType/OpenType font for `<text>`.
 */
export function register_font(data: Uint8Array | number[]): void;

/**
 * Renders `svg`. With `width` and/or `height` the drawing is scaled to fit
 * (or, with `cover`, to cover) that box; otherwise `scale` × intrinsic size.
 */
export function render(svg: Uint8Array | number[], width: number | null | undefined, height: number | null | undefined, scale: number | null | undefined, cover: boolean): Raster;

export function start(): void;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_get_raster_height: (a: number) => number;
    readonly __wbg_get_raster_width: (a: number) => number;
    readonly __wbg_raster_free: (a: number, b: number) => void;
    readonly __wbg_set_raster_height: (a: number, b: number) => void;
    readonly __wbg_set_raster_width: (a: number, b: number) => void;
    readonly needs_fonts: (a: number, b: number) => number;
    readonly raster_into_rgba: (a: number) => [number, number];
    readonly register_font: (a: number, b: number) => void;
    readonly render: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly start: () => void;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
