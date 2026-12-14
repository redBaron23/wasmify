#!/usr/bin/env sh
# C compiler for wasm32-unknown-unknown (used by libwebp-sys via the `cc`
# crate, see .cargo/config.toml). Needs an LLVM clang with the WebAssembly
# target (Linux distro clang works; on macOS use Homebrew's llvm). Override
# the binary with WASM_CLANG=/path/to/clang.
here=$(cd "$(dirname "$0")" && pwd)
exec "${WASM_CLANG:-clang}" -ffreestanding -isystem "$here/include" "$@"
