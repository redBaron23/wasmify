//! WebP encoding with libwebp.

use std::ffi::c_int;

use libwebp_sys as sys;

use crate::Error;

pub enum Layout {
    Rgb,
    Rgba,
}

/// Encodes 8-bit RGB/RGBA pixels. `quality` 100 means lossless.
pub fn encode(
    pixels: &[u8],
    layout: Layout,
    width: u32,
    height: u32,
    quality: u8,
    icc: Option<&[u8]>,
    exif: Option<&[u8]>,
) -> Result<Vec<u8>, Error> {
    let err = |what: &str| Error::Encode(format!("WebP {what}"));
    let (w, h) = (width as c_int, height as c_int);
    if width > 16383 || height > 16383 {
        return Err(Error::Encode(
            "WebP supports at most 16383×16383 pixels".into(),
        ));
    }

    let mut config =
        sys::WebPConfig::new_with_preset(sys::WebPPreset::WEBP_PRESET_DEFAULT, quality as f32)
            .map_err(|_| err("config"))?;
    if quality >= 100 {
        config.lossless = 1;
        config.quality = 75.0; // effort for lossless
        config.exact = 0;
    }
    config.method = 4;
    // Sharper colour edges (RGB→YUV with iterative refinement).
    config.use_sharp_yuv = if quality >= 85 { 1 } else { 0 };
    if unsafe { sys::WebPValidateConfig(&config) } == 0 {
        return Err(err("invalid config"));
    }

    let mut picture = sys::WebPPicture::new().map_err(|_| err("picture"))?;
    picture.width = w;
    picture.height = h;
    picture.use_argb = config.lossless;

    let mut writer = std::mem::MaybeUninit::<sys::WebPMemoryWriter>::uninit();
    let encoded = unsafe {
        sys::WebPMemoryWriterInit(writer.as_mut_ptr());
        let mut writer = writer.assume_init();
        let imported = match layout {
            Layout::Rgb => sys::WebPPictureImportRGB(&mut picture, pixels.as_ptr(), w * 3),
            Layout::Rgba => sys::WebPPictureImportRGBA(&mut picture, pixels.as_ptr(), w * 4),
        };
        if imported == 0 {
            sys::WebPPictureFree(&mut picture);
            return Err(err("out of memory"));
        }
        picture.writer = Some(sys::WebPMemoryWrite);
        picture.custom_ptr = &mut writer as *mut _ as *mut std::ffi::c_void;
        let ok = sys::WebPEncode(&config, &mut picture);
        sys::WebPPictureFree(&mut picture);
        let out = if ok != 0 {
            Ok(std::slice::from_raw_parts(writer.mem, writer.size).to_vec())
        } else {
            Err(Error::Encode(format!(
                "WebP encoding failed ({:?})",
                picture.error_code
            )))
        };
        sys::WebPMemoryWriterClear(&mut writer);
        out?
    };

    if icc.is_none() && exif.is_none() {
        return Ok(encoded);
    }
    add_chunks(&encoded, icc, exif).ok_or_else(|| err("metadata"))
}

/// Adds ICCP/EXIF chunks with libwebp's muxer.
fn add_chunks(webp: &[u8], icc: Option<&[u8]>, exif: Option<&[u8]>) -> Option<Vec<u8>> {
    unsafe {
        let data = sys::WebPData {
            bytes: webp.as_ptr(),
            size: webp.len(),
        };
        let mux = sys::WebPMuxCreateInternal(&data, 1, sys::WebPGetMuxABIVersion());
        if mux.is_null() {
            return None;
        }
        let mut ok = true;
        for (fourcc, payload) in [(b"ICCP\0", icc), (b"EXIF\0", exif)] {
            if let Some(payload) = payload {
                let chunk = sys::WebPData {
                    bytes: payload.as_ptr(),
                    size: payload.len(),
                };
                ok &= sys::WebPMuxSetChunk(mux, fourcc.as_ptr() as *const _, &chunk, 1)
                    == sys::WebPMuxError::WEBP_MUX_OK;
            }
        }
        let mut assembled = sys::WebPData {
            bytes: std::ptr::null(),
            size: 0,
        };
        ok &= sys::WebPMuxAssemble(mux, &mut assembled) == sys::WebPMuxError::WEBP_MUX_OK;
        sys::WebPMuxDelete(mux);
        let out = ok.then(|| std::slice::from_raw_parts(assembled.bytes, assembled.size).to_vec());
        sys::WebPDataClear(&mut assembled);
        out
    }
}
