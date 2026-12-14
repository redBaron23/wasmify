//! The handful of libc functions libwebp needs on wasm32-unknown-unknown
//! (which has no libc). Declared in `wasm-libc/include`.
//!
//! `memcpy`/`memset`/`memmove`/`memcmp` come from Rust's compiler-builtins.

use std::alloc::{Layout, alloc, alloc_zeroed, dealloc, realloc as rs_realloc};
use std::ffi::c_void;

/// Every block starts with a header storing its total size; 16 keeps the
/// payload aligned for any C type.
const HEADER: usize = 16;
const ALIGN: usize = 16;

fn header_layout(size: usize) -> Option<Layout> {
    Layout::from_size_align(size.checked_add(HEADER)?, ALIGN).ok()
}

unsafe fn finish(base: *mut u8, size: usize) -> *mut c_void {
    if base.is_null() {
        return std::ptr::null_mut();
    }
    unsafe {
        (base as *mut usize).write(size);
        base.add(HEADER) as *mut c_void
    }
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn malloc(size: usize) -> *mut c_void {
    unsafe {
        match header_layout(size) {
            Some(layout) => finish(alloc(layout), size),
            None => std::ptr::null_mut(),
        }
    }
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn calloc(count: usize, size: usize) -> *mut c_void {
    let Some(total) = count.checked_mul(size) else {
        return std::ptr::null_mut();
    };
    unsafe {
        match header_layout(total) {
            Some(layout) => finish(alloc_zeroed(layout), total),
            None => std::ptr::null_mut(),
        }
    }
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn realloc(ptr: *mut c_void, size: usize) -> *mut c_void {
    unsafe {
        if ptr.is_null() {
            return malloc(size);
        }
        let base = (ptr as *mut u8).sub(HEADER);
        let old = (base as *const usize).read();
        let (Some(old_layout), Some(_)) = (header_layout(old), header_layout(size)) else {
            return std::ptr::null_mut();
        };
        finish(rs_realloc(base, old_layout, size + HEADER), size)
    }
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn free(ptr: *mut c_void) {
    if ptr.is_null() {
        return;
    }
    unsafe {
        let base = (ptr as *mut u8).sub(HEADER);
        let size = (base as *const usize).read();
        if let Some(layout) = header_layout(size) {
            dealloc(base, layout);
        }
    }
}

#[unsafe(no_mangle)]
pub unsafe extern "C" fn qsort(
    base: *mut c_void,
    count: usize,
    size: usize,
    cmp: unsafe extern "C" fn(*const c_void, *const c_void) -> i32,
) {
    if count < 2 || size == 0 {
        return;
    }
    unsafe {
        let bytes = std::slice::from_raw_parts_mut(base as *mut u8, count * size);
        let mut order: Vec<usize> = (0..count).collect();
        order.sort_by(|&a, &b| {
            let pa = bytes.as_ptr().add(a * size) as *const c_void;
            let pb = bytes.as_ptr().add(b * size) as *const c_void;
            cmp(pa, pb).cmp(&0)
        });
        let sorted: Vec<u8> = order
            .iter()
            .flat_map(|&i| bytes[i * size..(i + 1) * size].iter().copied())
            .collect();
        bytes.copy_from_slice(&sorted);
    }
}
