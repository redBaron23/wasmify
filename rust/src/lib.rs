use std::io::Cursor;

use image::codecs::avif::AvifEncoder;
use image::codecs::bmp::BmpEncoder;
use image::codecs::gif::GifEncoder;
use image::codecs::ico::IcoEncoder;
use image::codecs::jpeg::JpegEncoder;
use image::codecs::png::PngEncoder;
use image::codecs::tiff::TiffEncoder;
use image::codecs::webp::WebPEncoder;
use image::imageops::FilterType;
use image::{DynamicImage, ImageEncoder, RgbImage, RgbaImage};
use serde::Deserialize;
use wasm_bindgen::prelude::*;

/// Options passed from JS. Unknown keys (video-only settings, etc.) are ignored.
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConversionOptions {
    format: String,
    #[serde(default = "default_quality")]
    quality: u32,
    /// Optional bounding box; the image is scaled down (never up) to fit it.
    max_width: Option<u32>,
    max_height: Option<u32>,
}

fn default_quality() -> u32 {
    80
}

/// ICO files can't store images larger than 256x256.
const ICO_MAX_SIZE: u32 = 256;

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

#[wasm_bindgen]
pub struct MediaConverter {
    options: ConversionOptions,
    progress_callback: Option<js_sys::Function>,
}

fn js_err(context: &str, e: impl std::fmt::Display) -> JsValue {
    JsValue::from_str(&format!("{context}: {e}"))
}

/// Flattens transparent pixels onto a white background (for formats without alpha).
fn flatten_on_white(img: &DynamicImage) -> RgbImage {
    if !img.color().has_alpha() {
        return img.to_rgb8();
    }
    let rgba = img.to_rgba8();
    let (w, h) = rgba.dimensions();
    let mut out = RgbImage::new(w, h);
    for (x, y, p) in rgba.enumerate_pixels() {
        let a = p[3] as u32;
        let blend = |c: u8| ((c as u32 * a + 255 * (255 - a)) / 255) as u8;
        out.put_pixel(x, y, image::Rgb([blend(p[0]), blend(p[1]), blend(p[2])]));
    }
    out
}

fn fit_within(img: DynamicImage, max_w: Option<u32>, max_h: Option<u32>) -> DynamicImage {
    let (w, h) = (img.width(), img.height());
    let mw = max_w.unwrap_or(u32::MAX).max(1);
    let mh = max_h.unwrap_or(u32::MAX).max(1);
    if w <= mw && h <= mh {
        return img;
    }
    img.resize(mw.min(w), mh.min(h), FilterType::Lanczos3)
}

#[wasm_bindgen]
impl MediaConverter {
    #[wasm_bindgen(constructor)]
    pub fn new(options: JsValue) -> Result<MediaConverter, JsValue> {
        let options: ConversionOptions = serde_wasm_bindgen::from_value(options)?;
        Ok(MediaConverter {
            options,
            progress_callback: None,
        })
    }

    #[wasm_bindgen]
    pub fn set_progress_callback(&mut self, callback: js_sys::Function) {
        self.progress_callback = Some(callback);
    }

    fn update_progress(&self, progress: f64) {
        if let Some(callback) = &self.progress_callback {
            let _ = callback.call1(&JsValue::null(), &JsValue::from(progress));
        }
    }

    /// Decodes any supported input (JPEG, PNG, WebP, GIF, BMP, TIFF, ICO...)
    /// and encodes it to `options.format`.
    #[wasm_bindgen]
    pub fn convert_image(&mut self, input_data: Vec<u8>) -> Result<Vec<u8>, JsValue> {
        self.update_progress(0.0);

        let img =
            image::load_from_memory(&input_data).map_err(|e| js_err("Error decoding image", e))?;
        drop(input_data);
        self.update_progress(30.0);

        let mut img = fit_within(img, self.options.max_width, self.options.max_height);
        let format = self.options.format.to_lowercase();
        if format == "ico" {
            img = fit_within(img, Some(ICO_MAX_SIZE), Some(ICO_MAX_SIZE));
        }
        self.update_progress(50.0);

        let quality = self.options.quality.clamp(1, 100);
        let (w, h) = (img.width(), img.height());
        let mut out = Vec::new();

        let result = match format.as_str() {
            "jpg" | "jpeg" => {
                let rgb = flatten_on_white(&img);
                JpegEncoder::new_with_quality(&mut out, quality as u8).write_image(
                    rgb.as_raw(),
                    w,
                    h,
                    image::ExtendedColorType::Rgb8,
                )
            }
            "png" => {
                let rgba = img.to_rgba8();
                PngEncoder::new(&mut out).write_image(
                    rgba.as_raw(),
                    w,
                    h,
                    image::ExtendedColorType::Rgba8,
                )
            }
            "webp" => {
                // The pure-Rust encoder is lossless only; lossy WebP is done
                // with the browser's canvas encoder on the JS side when available.
                let rgba = img.to_rgba8();
                WebPEncoder::new_lossless(&mut out).write_image(
                    rgba.as_raw(),
                    w,
                    h,
                    image::ExtendedColorType::Rgba8,
                )
            }
            "avif" => {
                let rgba = img.to_rgba8();
                // speed 8 (of 1-10) keeps single-threaded wasm encoding fast.
                AvifEncoder::new_with_speed_quality(&mut out, 8, quality as u8).write_image(
                    rgba.as_raw(),
                    w,
                    h,
                    image::ExtendedColorType::Rgba8,
                )
            }
            "gif" => {
                let rgba: RgbaImage = img.to_rgba8();
                // Lower speed = better palette; map quality onto 1..30.
                let speed = (30 - (quality as i32 * 29 / 100)).clamp(1, 30);
                let mut encoder = GifEncoder::new_with_speed(&mut out, speed);
                encoder.encode_frame(image::Frame::new(rgba))
            }
            "bmp" => {
                let rgba = img.to_rgba8();
                BmpEncoder::new(&mut out).write_image(
                    rgba.as_raw(),
                    w,
                    h,
                    image::ExtendedColorType::Rgba8,
                )
            }
            "tif" | "tiff" => {
                let rgba = img.to_rgba8();
                TiffEncoder::new(Cursor::new(&mut out)).write_image(
                    rgba.as_raw(),
                    w,
                    h,
                    image::ExtendedColorType::Rgba8,
                )
            }
            "ico" => {
                let rgba = img.to_rgba8();
                IcoEncoder::new(&mut out).write_image(
                    rgba.as_raw(),
                    w,
                    h,
                    image::ExtendedColorType::Rgba8,
                )
            }
            other => {
                return Err(JsValue::from_str(&format!(
                    "Unsupported output format: {other}"
                )))
            }
        };

        result.map_err(|e| js_err("Error encoding image", e))?;
        self.update_progress(100.0);
        Ok(out)
    }
}

#[cfg(test)]
mod tests;
