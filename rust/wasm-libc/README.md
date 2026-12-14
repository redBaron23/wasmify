# wasm-libc

Just enough of a C standard library for compiling libwebp to
`wasm32-unknown-unknown` (which has no libc):

- `include/` — header declarations (assert is a no-op, `abs` is inline).
- `../src/libc_shim.rs` — `malloc`, `calloc`, `realloc`, `free` and `qsort`
  implemented on top of Rust's allocator and sort.
- `clang.sh` — the C compiler wrapper `cc` uses for the wasm target
  (configured in `../.cargo/config.toml`).

Requirements: an LLVM `clang` with the WebAssembly backend (any Linux distro
clang; on macOS `brew install llvm` and set `WASM_CLANG=$(brew --prefix llvm)/bin/clang`).

If a libwebp update starts using another libc function, the wasm link fails
with `undefined symbol: <name>`; declare it here and implement it in
`libc_shim.rs`.
