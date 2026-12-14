//! Native unit tests for the encoder (`cargo test`).
//!
//! They exercise `MediaConverter::convert_image` directly. Only success paths
//! are asserted here: building a `JsValue` (the error type) panics outside
//! wasm32, so error cases are covered by the browser E2E tests instead.

use super::*;
use image::{GenericImageView, ImageFormat, Rgba};

fn converter(format: &str, quality: u32) -> MediaConverter {
    MediaConverter {
        options: ConversionOptions {
            format: format.to_string(),
            quality,
            max_width: None,
            max_height: None,
        },
        progress_callback: None,
    }
}

/// A small RGBA image with a transparent half, encoded as PNG.
fn sample_png(w: u32, h: u32) -> Vec<u8> {
    let img = RgbaImage::from_fn(w, h, |x, y| {
        if x < w / 2 {
            Rgba([255, 0, 0, 255])
        } else {
            Rgba([0, (y * 255 / h.max(1)) as u8, 255, 0])
        }
    });
    let mut out = Vec::new();
    DynamicImage::ImageRgba8(img)
        .write_to(&mut Cursor::new(&mut out), ImageFormat::Png)
        .unwrap();
    out
}

fn convert(format: &str, input: &[u8]) -> Vec<u8> {
    converter(format, 80)
        .convert_image(input.to_vec())
        .unwrap_or_else(|_| panic!("converting to {format} failed"))
}

#[test]
fn converts_png_to_every_output_format() {
    let input = sample_png(32, 24);
    let cases = [
        ("jpg", ImageFormat::Jpeg),
        ("jpeg", ImageFormat::Jpeg),
        ("png", ImageFormat::Png),
        ("webp", ImageFormat::WebP),
        ("gif", ImageFormat::Gif),
        ("bmp", ImageFormat::Bmp),
        ("tiff", ImageFormat::Tiff),
        ("tif", ImageFormat::Tiff),
        ("ico", ImageFormat::Ico),
    ];
    for (format, expected) in cases {
        let out = convert(format, &input);
        assert_eq!(
            image::guess_format(&out).unwrap(),
            expected,
            "output format for {format}"
        );
        let decoded = image::load_from_memory(&out).unwrap();
        assert_eq!(decoded.dimensions(), (32, 24), "dimensions for {format}");
    }
}

#[test]
fn encodes_avif() {
    // The `image` crate is built without an AVIF decoder (the browser decodes
    // AVIF), so check the ISO-BMFF brand instead of decoding.
    let out = convert("avif", &sample_png(16, 16));
    assert_eq!(&out[4..8], b"ftyp");
    assert_eq!(&out[8..12], b"avif");
}

#[test]
fn format_is_case_insensitive() {
    let out = convert("PNG", &sample_png(4, 4));
    assert_eq!(image::guess_format(&out).unwrap(), ImageFormat::Png);
}

#[test]
fn reads_other_input_formats() {
    let jpeg = convert("jpg", &sample_png(20, 10));
    for format in ["png", "webp", "bmp"] {
        let out = convert(format, &jpeg);
        assert_eq!(
            image::load_from_memory(&out).unwrap().dimensions(),
            (20, 10)
        );
    }
}

#[test]
fn png_and_webp_keep_transparency() {
    let input = sample_png(8, 8);
    for format in ["png", "webp"] {
        let out = image::load_from_memory(&convert(format, &input))
            .unwrap()
            .to_rgba8();
        assert_eq!(out.get_pixel(0, 0)[3], 255, "{format} opaque half");
        assert_eq!(out.get_pixel(7, 0)[3], 0, "{format} transparent half");
    }
}

#[test]
fn jpeg_flattens_transparency_on_white() {
    let rgba = RgbaImage::from_pixel(4, 4, Rgba([0, 0, 0, 0]));
    let flat = flatten_on_white(&DynamicImage::ImageRgba8(rgba));
    assert!(flat.pixels().all(|p| p.0 == [255, 255, 255]));

    let half = RgbaImage::from_pixel(1, 1, Rgba([0, 0, 0, 128]));
    let flat = flatten_on_white(&DynamicImage::ImageRgba8(half));
    let v = flat.get_pixel(0, 0)[0];
    assert!(
        (125..=129).contains(&v),
        "50% black on white is mid grey, got {v}"
    );
}

#[test]
fn ico_output_is_capped_at_256px() {
    let out = convert("ico", &sample_png(600, 300));
    let decoded = image::load_from_memory(&out).unwrap();
    assert_eq!(decoded.dimensions(), (256, 128));
}

#[test]
fn bounding_box_only_scales_down() {
    let img = DynamicImage::ImageRgba8(RgbaImage::new(400, 200));
    assert_eq!(
        fit_within(img.clone(), Some(100), None).dimensions(),
        (100, 50)
    );
    assert_eq!(
        fit_within(img.clone(), None, Some(50)).dimensions(),
        (100, 50)
    );
    assert_eq!(
        fit_within(img.clone(), Some(1000), Some(1000)).dimensions(),
        (400, 200)
    );
    assert_eq!(fit_within(img, None, None).dimensions(), (400, 200));
}

#[test]
fn max_size_option_is_applied() {
    let mut c = converter("png", 80);
    c.options.max_width = Some(10);
    let out = c.convert_image(sample_png(40, 20)).ok().unwrap();
    let decoded = image::load_from_memory(&out).unwrap();
    assert_eq!(decoded.dimensions(), (10, 5));
}

#[test]
fn quality_changes_jpeg_size() {
    let input = sample_png(64, 64);
    let low = converter("jpg", 10)
        .convert_image(input.clone())
        .ok()
        .unwrap();
    let high = converter("jpg", 100).convert_image(input).ok().unwrap();
    assert!(low.len() < high.len(), "{} >= {}", low.len(), high.len());
}

#[test]
fn quality_out_of_range_is_clamped() {
    for q in [0, 1000] {
        let out = converter("jpg", q)
            .convert_image(sample_png(8, 8))
            .ok()
            .unwrap();
        assert_eq!(image::guess_format(&out).unwrap(), ImageFormat::Jpeg);
    }
}

#[test]
fn lists_supported_output_formats() {
    let formats = supported_output_formats();
    for f in ["jpg", "png", "webp", "avif", "gif", "bmp", "tiff", "ico"] {
        assert!(formats.iter().any(|x| x == f), "missing {f}");
    }
}
