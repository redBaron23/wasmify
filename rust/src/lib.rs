//! Wasmify image engine: decode (JPEG, PNG, WebP, GIF, BMP, TIFF, ICO, HEIC,
//! SVG…), edit (rotate, flip, crop, resize) and encode (JPEG, PNG, WebP,
//! AVIF, GIF, BMP, TIFF, ICO) entirely in WebAssembly.

mod decode;
mod edit;
mod encode;
mod exif;
#[cfg(target_arch = "wasm32")]
mod libc_shim;
mod options;
mod webp;

use std::fmt;

use image::DynamicImage;
use wasm_bindgen::prelude::*;

pub use options::Options;

#[derive(Debug)]
pub enum Error {
    Decode(String),
    Encode(String),
    TooLarge,
    Options(String),
}

impl Error {
    fn decode(e: impl fmt::Display) -> Error {
        Error::Decode(e.to_string())
    }
    fn encode(e: impl fmt::Display) -> Error {
        Error::Encode(e.to_string())
    }
}

impl fmt::Display for Error {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            // The JS side keys its browser-decoder fallback off this prefix.
            Error::Decode(e) => write!(f, "Error decoding image: {e}"),
            Error::Encode(e) => write!(f, "Error encoding image: {e}"),
            Error::TooLarge => write!(f, "This image is too large to process in the browser"),
            Error::Options(e) => write!(f, "Invalid options: {e}"),
        }
    }
}

impl From<Error> for JsValue {
    fn from(e: Error) -> JsValue {
        js_sys::Error::new(&e.to_string()).into()
    }
}

#[wasm_bindgen(start)]
pub fn start() {
    console_error_panic_hook::set_once();
}

/// Output formats this module can encode.
#[wasm_bindgen]
pub fn supported_output_formats() -> Vec<String> {
    ["jpg", "png", "webp", "avif", "gif", "bmp", "tiff", "ico"]
        .iter()
        .map(|s| s.to_string())
        .collect()
}

/// Detected input format: "heic", "svg", "avif", "jpeg", "png"… or "".
#[wasm_bindgen]
pub fn sniff_format(input: &[u8]) -> String {
    match decode::sniff(input) {
        Some(decode::SourceFormat::Heic) => "heic".into(),
        Some(decode::SourceFormat::Svg) => "svg".into(),
        Some(decode::SourceFormat::Raster(f)) => {
            f.extensions_str().first().copied().unwrap_or("").into()
        }
        None => String::new(),
    }
}

/// Whether [`process`] can decode `input`. Otherwise the caller decodes it
/// (SVG via svg-renderer, AVIF via the browser) and uses [`process_rgba`].
#[wasm_bindgen]
pub fn can_decode(input: &[u8]) -> bool {
    match decode::sniff(input) {
        Some(decode::SourceFormat::Raster(f)) => f != image::ImageFormat::Avif,
        Some(decode::SourceFormat::Heic) => true,
        _ => false,
    }
}

#[wasm_bindgen]
pub struct ProcessResult {
    bytes: Vec<u8>,
    /// Output dimensions.
    pub width: u32,
    pub height: u32,
    /// Quality actually used (differs from the request with a target size).
    pub quality: u8,
}

#[wasm_bindgen]
impl ProcessResult {
    /// Moves the encoded file out (the result is consumed).
    pub fn into_bytes(self) -> Vec<u8> {
        self.bytes
    }
}

struct Progress(Option<js_sys::Function>);

impl Progress {
    fn report(&self, value: f64) {
        if let Some(f) = &self.0 {
            let _ = f.call1(&JsValue::NULL, &JsValue::from(value));
        }
    }
}

fn parse_options(options: JsValue) -> Result<Options, Error> {
    let opts: Options =
        serde_wasm_bindgen::from_value(options).map_err(|e| Error::Options(e.to_string()))?;
    if !matches!(opts.rotate % 360, 0 | 90 | 180 | 270) {
        return Err(Error::Options("rotate must be 0, 90, 180 or 270".into()));
    }
    Ok(opts)
}

/// Decodes `input`, applies the edits in `options` and encodes it to
/// `options.format`. `progress` is called with 0–100.
#[wasm_bindgen]
pub fn process(
    input: &[u8],
    options: JsValue,
    progress: Option<js_sys::Function>,
) -> Result<ProcessResult, JsValue> {
    let opts = parse_options(options)?;
    Ok(run(Source::Encoded(input), &opts, &Progress(progress))?)
}

/// Like [`process`], for pixels the browser already decoded (RGBA8,
/// unpremultiplied, `width * height * 4` bytes).
#[wasm_bindgen]
pub fn process_rgba(
    rgba: Vec<u8>,
    width: u32,
    height: u32,
    options: JsValue,
    progress: Option<js_sys::Function>,
) -> Result<ProcessResult, JsValue> {
    let opts = parse_options(options)?;
    let img = image::RgbaImage::from_raw(width, height, rgba)
        .ok_or_else(|| Error::Decode("pixel buffer does not match its size".into()))?;
    Ok(run(
        Source::Pixels(DynamicImage::ImageRgba8(img)),
        &opts,
        &Progress(progress),
    )?)
}

enum Source<'a> {
    Encoded(&'a [u8]),
    Pixels(DynamicImage),
}

/// Native entry point (tests, benchmarks): same pipeline as [`process`].
pub fn process_bytes(input: &[u8], opts: &Options) -> Result<(Vec<u8>, u32, u32, u8), Error> {
    let r = run(Source::Encoded(input), opts, &Progress(None))?;
    Ok((r.bytes, r.width, r.height, r.quality))
}

fn run(source: Source, opts: &Options, progress: &Progress) -> Result<ProcessResult, Error> {
    progress.report(0.0);
    let format = opts.format();

    let decoded = match source {
        Source::Encoded(bytes) => decode::decode(bytes)?,
        Source::Pixels(image) => decode::Decoded {
            image,
            icc: None,
            exif: None,
        },
    };
    progress.report(30.0);

    let img = edit::apply(decoded.image, opts);
    progress.report(50.0);

    let meta = encode::Metadata {
        icc: decoded.icc,
        exif: if opts.strip_metadata {
            None
        } else {
            decoded.exif.as_deref().map(exif::reset_orientation)
        },
    };

    let quality = opts.quality.clamp(1, 100);
    let (bytes, quality) = match opts.target_size {
        Some(target) if encode::supports_target_size(&format) => {
            encode::encode_to_size(&img, &format, quality, target, &meta, |p| {
                progress.report(50.0 + p * 45.0)
            })?
        }
        _ => (encode::encode(&img, &format, quality, &meta)?, quality),
    };
    let (width, height) = if format == "ico" {
        let side = img.width().max(img.height()).min(encode::ICO_MAX_SIZE);
        (side, side)
    } else {
        (img.width(), img.height())
    };
    progress.report(100.0);
    Ok(ProcessResult {
        bytes,
        width,
        height,
        quality,
    })
}

#[cfg(test)]
mod tests;
