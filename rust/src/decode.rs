//! Decoding: everything the `image` crate reads, plus HEIC/HEIF
//! (`heic-decoder`). EXIF orientation is applied to the pixels so outputs
//! (which carry no orientation tag) display upright. SVG is rasterized by the
//! separate `svg-renderer` module and AVIF by the browser; both then arrive
//! here as raw RGBA.

use std::io::Cursor;

use image::{DynamicImage, ImageDecoder, ImageReader, RgbImage, RgbaImage};

use crate::Error;

/// Largest raster we will create, in pixels (≈ 16k × 16k worth of RGBA would
/// not fit in wasm32's 4 GiB address space).
pub const MAX_PIXELS: u64 = 120_000_000;

pub struct Decoded {
    pub image: DynamicImage,
    pub icc: Option<Vec<u8>>,
    /// Raw EXIF (TIFF header first), orientation already applied to pixels.
    pub exif: Option<Vec<u8>>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum SourceFormat {
    Raster(image::ImageFormat),
    Heic,
    Svg,
}

pub fn sniff(bytes: &[u8]) -> Option<SourceFormat> {
    if is_heif(bytes) {
        return Some(SourceFormat::Heic);
    }
    if let Ok(format) = image::guess_format(bytes) {
        return Some(SourceFormat::Raster(format));
    }
    if is_svg(bytes) {
        return Some(SourceFormat::Svg);
    }
    None
}

fn is_heif(bytes: &[u8]) -> bool {
    if bytes.len() < 12 || &bytes[4..8] != b"ftyp" {
        return false;
    }
    // AVIF shares the container; it is handled by the browser decoder.
    let brand = &bytes[8..12];
    if brand == b"avif" || brand == b"avis" {
        return false;
    }
    matches!(
        brand,
        b"heic" | b"heix" | b"heim" | b"heis" | b"hevc" | b"hevx" | b"mif1" | b"msf1"
    ) && !compatible_brands(bytes).any(|b| b == b"avif")
}

fn compatible_brands(bytes: &[u8]) -> impl Iterator<Item = &[u8]> {
    let size = u32::from_be_bytes([bytes[0], bytes[1], bytes[2], bytes[3]]) as usize;
    let end = size.min(bytes.len());
    bytes
        .get(16..end)
        .unwrap_or_default()
        .as_chunks::<4>()
        .0
        .iter()
        .map(|b| b.as_slice())
}

fn is_svg(bytes: &[u8]) -> bool {
    // gzip-compressed SVG (svgz)
    if bytes.starts_with(&[0x1f, 0x8b]) {
        return true;
    }
    let head = &bytes[..bytes.len().min(4096)];
    let text = String::from_utf8_lossy(head);
    text.contains("<svg")
}

pub fn decode(bytes: &[u8]) -> Result<Decoded, Error> {
    match sniff(bytes) {
        Some(SourceFormat::Heic) => decode_heic(bytes),
        Some(SourceFormat::Svg) => Err(Error::Decode(
            "SVG is rendered by the svg-renderer module".into(),
        )),
        Some(SourceFormat::Raster(format)) => decode_raster(bytes, format),
        None => Err(Error::Decode("unrecognized image format".into())),
    }
}

fn decode_raster(bytes: &[u8], format: image::ImageFormat) -> Result<Decoded, Error> {
    let mut reader = ImageReader::with_format(Cursor::new(bytes), format);
    let mut limits = image::Limits::default();
    limits.max_alloc = Some(MAX_PIXELS * 4);
    reader.limits(limits);
    let mut decoder = reader.into_decoder().map_err(Error::decode)?;
    let icc = decoder.icc_profile().ok().flatten();
    let exif = decoder.exif_metadata().ok().flatten();
    let orientation = decoder
        .orientation()
        .unwrap_or(image::metadata::Orientation::NoTransforms);
    let mut image = DynamicImage::from_decoder(decoder).map_err(Error::decode)?;
    image.apply_orientation(orientation);
    Ok(Decoded { image, icc, exif })
}

fn decode_heic(bytes: &[u8]) -> Result<Decoded, Error> {
    let info = heic_decoder::probe(bytes).map_err(Error::decode)?;
    if (info.width as u64) * (info.height as u64) > MAX_PIXELS {
        return Err(Error::TooLarge);
    }
    // The decoder applies the container's rotation/mirror (irot/imir), which
    // is authoritative for HEIF; EXIF orientation in HEIC is informational.
    let decoded = heic_decoder::decode(bytes).map_err(Error::decode)?;
    let (w, h) = (decoded.width as u32, decoded.height as u32);
    let image = if decoded.alpha.is_some() {
        let rgba = decoded.to_rgba8().map_err(Error::decode)?;
        RgbaImage::from_raw(w, h, rgba.data).map(DynamicImage::ImageRgba8)
    } else {
        let rgb = decoded.to_rgb8().map_err(Error::decode)?;
        RgbImage::from_raw(w, h, rgb.data).map(DynamicImage::ImageRgb8)
    }
    .ok_or_else(|| Error::Decode("HEIC buffer size mismatch".into()))?;
    let metadata = decoded.metadata;
    Ok(Decoded {
        image,
        icc: metadata.icc_profile,
        exif: metadata.exif,
    })
}
