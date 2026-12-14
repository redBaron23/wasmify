/* Minimal libc headers so the vendored C codecs (libwebp) compile for
 * wasm32-unknown-unknown. Implementations live in rust/src/libc_shim.rs. */
#pragma once
#define assert(x) ((void)0)
#define static_assert _Static_assert
