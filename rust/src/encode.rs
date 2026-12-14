//! Encoders for every output format, with quality control for lossy ones.

use std::io::Cursor;

use image::codecs::avif::AvifEncoder;
use image::codecs::bmp::BmpEncoder;
use image::codecs::gif::GifEncoder;
use image::codecs::ico::IcoEncoder;
use image::codecs::png::{CompressionType, FilterType, PngEncoder};
use image::codecs::tiff::TiffEncoder;
use image::{DynamicImage, ExtendedColorType, ImageEncoder, RgbImage};

use crate::Error;

/// ICO files can't store images larger than 256×256.
pub const ICO_MAX_SIZE: u32 = 256;

/// AVIF encoder speed (1 = slowest/smallest, 10 = fastest). wasm32 runs
/// rav1e single-threaded without assembly, so favour speed.
const AVIF_SPEED: u8 = 9;

/// Metadata to embed in the output (when the format supports it).
#[derive(Default, Clone)]
pub struct Metadata {
    pub icc: Option<Vec<u8>>,
    /// TIFF-structured EXIF (no `Exif\0\0` prefix), orientation reset to 1.
    pub exif: Option<Vec<u8>>,
}

/// Formats whose size can be traded for quality (WebP at 100 is lossless,
/// lower settings switch to lossy).
pub fn supports_target_size(format: &str) -> bool {
    matches!(format, "jpg" | "webp" | "avif")
}

/// Pixel layout to hand to encoders: the smallest that loses nothing.
enum Pixels {
    L8(Vec<u8>),
    La8(Vec<u8>),
    Rgb8(Vec<u8>),
    Rgba8(Vec<u8>),
}

impl Pixels {
    fn from(img: &DynamicImage, allow_gray: bool) -> Pixels {
        let alpha = img.color().has_alpha() && !is_opaque(img);
        let gray = allow_gray && !img.color().has_color();
        match (gray, alpha) {
            (true, false) => Pixels::L8(img.to_luma8().into_raw()),
            (true, true) => Pixels::La8(img.to_luma_alpha8().into_raw()),
            (false, false) => Pixels::Rgb8(img.to_rgb8().into_raw()),
            (false, true) => Pixels::Rgba8(img.to_rgba8().into_raw()),
        }
    }

    fn parts(&self) -> (&[u8], ExtendedColorType) {
        match self {
            Pixels::L8(d) => (d, ExtendedColorType::L8),
            Pixels::La8(d) => (d, ExtendedColorType::La8),
            Pixels::Rgb8(d) => (d, ExtendedColorType::Rgb8),
            Pixels::Rgba8(d) => (d, ExtendedColorType::Rgba8),
        }
    }
}

fn is_opaque(img: &DynamicImage) -> bool {
    match img {
        DynamicImage::ImageRgba8(b) => b.pixels().all(|p| p[3] == 255),
        DynamicImage::ImageLumaA8(b) => b.pixels().all(|p| p[1] == 255),
        DynamicImage::ImageRgba16(b) => b.pixels().all(|p| p[3] == u16::MAX),
        DynamicImage::ImageLumaA16(b) => b.pixels().all(|p| p[1] == u16::MAX),
        _ => !img.color().has_alpha(),
    }
}

/// Flattens transparent pixels onto white (for formats without alpha).
fn flatten_on_white(img: &DynamicImage) -> RgbImage {
    if !img.color().has_alpha() {
        return img.to_rgb8();
    }
    let rgba = img.to_rgba8();
    let (w, h) = rgba.dimensions();
    let mut out = Vec::with_capacity((w * h * 3) as usize);
    for p in rgba.pixels() {
        let a = p[3] as u32;
        for c in &p.0[..3] {
            out.push(((*c as u32 * a + 255 * (255 - a) + 127) / 255) as u8);
        }
    }
    RgbImage::from_raw(w, h, out).expect("buffer size")
}

pub fn encode(
    img: &DynamicImage,
    format: &str,
    quality: u8,
    meta: &Metadata,
) -> Result<Vec<u8>, Error> {
    let quality = quality.clamp(1, 100);
    let (w, h) = (img.width(), img.height());
    let mut out = Vec::new();

    match format {
        "jpg" => {
            let rgb = flatten_on_white(img);
            let mut enc = jpeg_encoder::Encoder::new(&mut out, quality);
            enc.set_progressive(true);
            enc.set_optimized_huffman_tables(true);
            // Full-resolution chroma keeps fine colour detail at high quality.
            enc.set_sampling_factor(if quality >= 90 {
                jpeg_encoder::SamplingFactor::R_4_4_4
            } else {
                jpeg_encoder::SamplingFactor::R_4_2_0
            });
            if let Some(icc) = &meta.icc {
                enc.add_icc_profile(icc).map_err(Error::encode)?;
            }
            if let Some(exif) = &meta.exif {
                enc.add_exif_metadata(exif).map_err(Error::encode)?;
            }
            let (w16, h16) = (u16::try_from(w), u16::try_from(h));
            let (Ok(w16), Ok(h16)) = (w16, h16) else {
                return Err(Error::Encode(
                    "JPEG supports at most 65535×65535 pixels".into(),
                ));
            };
            enc.encode(rgb.as_raw(), w16, h16, jpeg_encoder::ColorType::Rgb)
                .map_err(Error::encode)?;
        }
        "png" => {
            let px = Pixels::from(img, true);
            let (data, color) = px.parts();
            // zlib level 6 is ~4× slower than level 2 for ~2% smaller files
            // on large photos; small images get the stronger setting.
            let level = if (w as u64) * (h as u64) <= 2_000_000 {
                CompressionType::Default
            } else {
                CompressionType::Level(2)
            };
            let mut enc = PngEncoder::new_with_quality(&mut out, level, FilterType::Adaptive);
            if let Some(icc) = &meta.icc {
                let _ = enc.set_icc_profile(icc.clone());
            }
            if let Some(exif) = &meta.exif {
                let _ = enc.set_exif_metadata(exif.clone());
            }
            enc.write_image(data, w, h, color).map_err(Error::encode)?;
        }
        "webp" => {
            let alpha = img.color().has_alpha() && !is_opaque(img);
            let (pixels, layout) = if alpha {
                (img.to_rgba8().into_raw(), crate::webp::Layout::Rgba)
            } else {
                (img.to_rgb8().into_raw(), crate::webp::Layout::Rgb)
            };
            out = crate::webp::encode(
                &pixels,
                layout,
                w,
                h,
                quality,
                meta.icc.as_deref(),
                meta.exif.as_deref(),
            )?;
        }
        "avif" => {
            let px = Pixels::from(img, false);
            let (data, color) = px.parts();
            let mut enc = AvifEncoder::new_with_speed_quality(&mut out, AVIF_SPEED, quality)
                .with_num_threads(Some(1));
            if let Some(exif) = &meta.exif {
                let _ = enc.set_exif_metadata(exif.clone());
            }
            enc.write_image(data, w, h, color).map_err(Error::encode)?;
        }
        "gif" => {
            let rgba = img.to_rgba8();
            // Lower speed = better palette; map quality onto 30..1.
            let speed = (30 - (quality as i32 * 29 / 100)).clamp(1, 30);
            let mut enc = GifEncoder::new_with_speed(&mut out, speed);
            enc.encode_frame(image::Frame::new(rgba))
                .map_err(Error::encode)?;
        }
        "bmp" => {
            let px = Pixels::from(img, false);
            let (data, color) = px.parts();
            BmpEncoder::new(&mut out)
                .write_image(data, w, h, color)
                .map_err(Error::encode)?;
        }
        "tiff" => {
            let px = Pixels::from(img, true);
            let (data, color) = px.parts();
            let mut enc = TiffEncoder::new(Cursor::new(&mut out));
            if let Some(icc) = &meta.icc {
                let _ = enc.set_icc_profile(icc.clone());
            }
            enc.write_image(data, w, h, color).map_err(Error::encode)?;
        }
        "ico" => {
            // Icons are square: fit inside 256×256, then centre on a
            // transparent square canvas.
            let fitted = if w > ICO_MAX_SIZE || h > ICO_MAX_SIZE {
                img.resize(
                    ICO_MAX_SIZE,
                    ICO_MAX_SIZE,
                    image::imageops::FilterType::Lanczos3,
                )
            } else {
                img.clone()
            };
            let side = fitted.width().max(fitted.height());
            let mut canvas = image::RgbaImage::new(side, side);
            let x = (side - fitted.width()) / 2;
            let y = (side - fitted.height()) / 2;
            image::imageops::overlay(&mut canvas, &fitted.to_rgba8(), x as i64, y as i64);
            IcoEncoder::new(&mut out)
                .write_image(canvas.as_raw(), side, side, ExtendedColorType::Rgba8)
                .map_err(Error::encode)?;
        }
        other => return Err(Error::Encode(format!("unsupported output format: {other}"))),
    }
    Ok(out)
}

/// Encodes at the highest quality ≤ `max_quality` whose output fits in
/// `target` bytes (binary search over full encodes). Falls back to the
/// smallest attempt when nothing fits.
pub fn encode_to_size(
    img: &DynamicImage,
    format: &str,
    max_quality: u8,
    target: u64,
    meta: &Metadata,
    mut progress: impl FnMut(f64),
) -> Result<(Vec<u8>, u8), Error> {
    let first = encode(img, format, max_quality, meta)?;
    if first.len() as u64 <= target {
        return Ok((first, max_quality));
    }
    // AVIF encodes are slow; use fewer steps (±6 quality points).
    let steps = if format == "avif" { 4 } else { 6 };
    let (mut lo, mut hi) = (1u8, max_quality.saturating_sub(1).max(1));
    let mut best: Option<(Vec<u8>, u8)> = None;
    let mut smallest = (first, max_quality);
    for step in 0..steps {
        if lo > hi {
            break;
        }
        let q = lo + (hi - lo) / 2;
        let out = encode(img, format, q, meta)?;
        progress((step + 1) as f64 / steps as f64);
        if out.len() < smallest.0.len() {
            smallest = (out.clone(), q);
        }
        if out.len() as u64 <= target {
            best = Some((out, q));
            lo = q + 1;
        } else {
            if q == 1 {
                break;
            }
            hi = q - 1;
        }
    }
    Ok(best.unwrap_or(smallest))
}
