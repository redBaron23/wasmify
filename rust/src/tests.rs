//! End-to-end tests of the native pipeline (`process_bytes`): decode → edit
//! → encode, for every output format. Module-level unit tests live next to
//! the code (edit.rs, exif.rs).

use super::*;
use image::{GenericImageView, ImageFormat, Rgba, RgbaImage};
use options::{Crop, Resize, ResizeMode};
use std::io::Cursor;

fn opts(format: &str) -> Options {
    Options {
        format: format.to_string(),
        quality: 80,
        target_size: None,
        max_width: None,
        max_height: None,
        resize: None,
        crop: None,
        rotate: 0,
        flip_horizontal: false,
        flip_vertical: false,
        strip_metadata: true,
    }
}

/// A small RGBA image with a transparent right half, encoded as PNG.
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

fn run(input: &[u8], o: &Options) -> (Vec<u8>, u32, u32) {
    let (bytes, w, h, _) =
        process_bytes(input, o).unwrap_or_else(|e| panic!("{} failed: {e}", o.format));
    (bytes, w, h)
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
        let (out, w, h) = run(&input, &opts(format));
        assert_eq!(image::guess_format(&out).unwrap(), expected, "{format}");
        let decoded = image::load_from_memory(&out).unwrap();
        assert_eq!(decoded.dimensions(), (w, h), "reported size for {format}");
        if format == "ico" {
            // Icons are padded to a square canvas.
            assert_eq!((w, h), (32, 32));
        } else {
            assert_eq!((w, h), (32, 24), "size for {format}");
        }
    }
}

#[test]
fn encodes_avif() {
    let (out, _, _) = run(&sample_png(16, 16), &opts("avif"));
    assert_eq!(&out[4..8], b"ftyp");
    assert_eq!(&out[8..12], b"avif");
}

#[test]
fn format_is_case_insensitive() {
    let (out, _, _) = run(&sample_png(4, 4), &opts("PNG"));
    assert_eq!(image::guess_format(&out).unwrap(), ImageFormat::Png);
}

#[test]
fn reads_its_own_outputs() {
    let input = sample_png(20, 10);
    for from in ["jpg", "webp", "bmp", "gif", "tiff"] {
        let (encoded, _, _) = run(&input, &opts(from));
        let (out, w, h) = run(&encoded, &opts("png"));
        assert_eq!((w, h), (20, 10), "{from} -> png");
        assert_eq!(image::guess_format(&out).unwrap(), ImageFormat::Png);
    }
}

#[test]
fn png_keeps_transparency_and_jpeg_flattens_it_on_white() {
    let input = sample_png(8, 8);
    let (png, _, _) = run(&input, &opts("png"));
    let png = image::load_from_memory(&png).unwrap().to_rgba8();
    assert_eq!(png.get_pixel(0, 0)[3], 255);
    assert_eq!(png.get_pixel(7, 0)[3], 0);

    let (jpg, _, _) = run(&input, &opts("jpg"));
    let jpg = image::load_from_memory(&jpg).unwrap().to_rgb8();
    let p = jpg.get_pixel(7, 0);
    assert!(
        p.0.iter().all(|&c| c > 230),
        "transparent -> white, got {p:?}"
    );
}

#[test]
fn ico_output_is_capped_at_256px() {
    let (out, w, h) = run(&sample_png(600, 300), &opts("ico"));
    assert!(w <= 256 && h <= 256, "{w}x{h}");
    let decoded = image::load_from_memory(&out).unwrap();
    assert!(decoded.width() <= 256 && decoded.height() <= 256);
}

#[test]
fn resize_fit_keeps_aspect_ratio() {
    let mut o = opts("png");
    o.resize = Some(Resize {
        width: Some(100),
        height: Some(100),
        ..Default::default()
    });
    let (_, w, h) = run(&sample_png(400, 200), &o);
    assert_eq!((w, h), (100, 50));
}

#[test]
fn resize_by_percent_and_stretch() {
    let mut o = opts("png");
    o.resize = Some(Resize {
        percent: Some(50.0),
        ..Default::default()
    });
    let (_, w, h) = run(&sample_png(40, 20), &o);
    assert_eq!((w, h), (20, 10));

    o.resize = Some(Resize {
        width: Some(30),
        height: Some(30),
        mode: ResizeMode::Stretch,
        ..Default::default()
    });
    let (_, w, h) = run(&sample_png(40, 20), &o);
    assert_eq!((w, h), (30, 30));
}

#[test]
fn does_not_upscale_unless_asked() {
    let mut o = opts("png");
    o.resize = Some(Resize {
        width: Some(1000),
        ..Default::default()
    });
    let (_, w, _) = run(&sample_png(40, 20), &o);
    assert_eq!(w, 40);
}

#[test]
fn rotate_swaps_dimensions_and_crop_to_aspect_ratio() {
    let mut o = opts("png");
    o.rotate = 90;
    let (_, w, h) = run(&sample_png(40, 20), &o);
    assert_eq!((w, h), (20, 40));

    let mut o = opts("png");
    o.crop = Some(Crop {
        aspect_ratio: Some(1.0),
        ..Default::default()
    });
    let (_, w, h) = run(&sample_png(40, 20), &o);
    assert_eq!((w, h), (20, 20));
}

#[test]
fn quality_changes_jpeg_size() {
    let input = sample_png(64, 64);
    let mut low = opts("jpg");
    low.quality = 10;
    let mut high = opts("jpg");
    high.quality = 100;
    assert!(run(&input, &low).0.len() < run(&input, &high).0.len());
}

#[test]
fn rejects_garbage_with_a_decode_error() {
    let err = process_bytes(b"definitely not an image", &opts("png")).unwrap_err();
    assert!(err.to_string().starts_with("Error decoding image"), "{err}");
}

#[test]
fn sniffs_formats() {
    assert_eq!(sniff_format(&sample_png(2, 2)), "png");
    assert_eq!(
        sniff_format(br#"<svg xmlns="http://www.w3.org/2000/svg"/>"#),
        "svg"
    );
    assert_eq!(sniff_format(b"nope"), "");
    assert!(can_decode(&sample_png(2, 2)));
}

#[test]
fn lists_supported_output_formats() {
    let formats = supported_output_formats();
    for f in ["jpg", "png", "webp", "avif", "gif", "bmp", "tiff", "ico"] {
        assert!(formats.iter().any(|x| x == f), "missing {f}");
    }
}
