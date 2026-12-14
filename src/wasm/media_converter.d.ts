/* tslint:disable */
/* eslint-disable */

/**
 * Chroma subsampling format
 */
export enum ChromaSampling {
    /**
     * Both vertically and horizontally subsampled.
     */
    Cs420 = 0,
    /**
     * Horizontally subsampled.
     */
    Cs422 = 1,
    /**
     * Not subsampled.
     */
    Cs444 = 2,
    /**
     * Monochrome.
     */
    Cs400 = 3,
}

export class ProcessResult {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Moves the encoded file out (the result is consumed).
     */
    into_bytes(): Uint8Array;
    height: number;
    /**
     * Quality actually used (differs from the request with a target size).
     */
    quality: number;
    /**
     * Output dimensions.
     */
    width: number;
}

/**
 * Whether [`process`] can decode `input`. Otherwise the caller decodes it
 * (SVG via svg-renderer, AVIF via the browser) and uses [`process_rgba`].
 */
export function can_decode(input: Uint8Array | number[]): boolean;

/**
 * Decodes `input`, applies the edits in `options` and encodes it to
 * `options.format`. `progress` is called with 0–100.
 */
export function process(input: Uint8Array | number[], options: any, progress?: Function | null): ProcessResult;

/**
 * Like [`process`], for pixels the browser already decoded (RGBA8,
 * unpremultiplied, `width * height * 4` bytes).
 */
export function process_rgba(rgba: Uint8Array | number[], width: number, height: number, options: any, progress?: Function | null): ProcessResult;

/**
 * Detected input format: "heic", "svg", "avif", "jpeg", "png"… or "".
 */
export function sniff_format(input: Uint8Array | number[]): string;

export function start(): void;

/**
 * Output formats this module can encode.
 */
export function supported_output_formats(): string[];

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_get_processresult_height: (a: number) => number;
    readonly __wbg_get_processresult_quality: (a: number) => number;
    readonly __wbg_get_processresult_width: (a: number) => number;
    readonly __wbg_processresult_free: (a: number, b: number) => void;
    readonly __wbg_set_processresult_height: (a: number, b: number) => void;
    readonly __wbg_set_processresult_quality: (a: number, b: number) => void;
    readonly __wbg_set_processresult_width: (a: number, b: number) => void;
    readonly calloc: (a: number, b: number) => number;
    readonly can_decode: (a: number, b: number) => number;
    readonly free: (a: number) => void;
    readonly malloc: (a: number) => number;
    readonly process: (a: number, b: number, c: any, d: number) => [number, number, number];
    readonly process_rgba: (a: number, b: number, c: number, d: number, e: any, f: number) => [number, number, number];
    readonly processresult_into_bytes: (a: number) => [number, number];
    readonly qsort: (a: number, b: number, c: number, d: number) => void;
    readonly realloc: (a: number, b: number) => number;
    readonly sniff_format: (a: number, b: number) => [number, number];
    readonly start: () => void;
    readonly supported_output_formats: () => [number, number];
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_exn_store: (a: number) => void;
    readonly __externref_table_alloc: () => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __externref_drop_slice: (a: number, b: number) => void;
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
