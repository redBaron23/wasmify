//! Geometry tools: rotate/flip, crop and resize.

use image::DynamicImage;
use image::imageops::FilterType;

use crate::options::{Crop, Options, Resize, ResizeMode};

/// Applies the user's rotate → flip → crop → resize, in that order (crop
/// rectangles are relative to the rotated image, as seen on screen).
pub fn apply(mut img: DynamicImage, opts: &Options) -> DynamicImage {
    img = match opts.rotate % 360 {
        90 => img.rotate90(),
        180 => img.rotate180(),
        270 => img.rotate270(),
        _ => img,
    };
    if opts.flip_horizontal {
        img = img.fliph();
    }
    if opts.flip_vertical {
        img = img.flipv();
    }
    if let Some(crop) = &opts.crop {
        img = apply_crop(img, crop);
    }
    if let Some(resize) = effective_resize(opts) {
        img = apply_resize(img, &resize);
    }
    img
}

/// Merges the legacy `maxWidth`/`maxHeight` bounding box into `resize`.
pub fn effective_resize(opts: &Options) -> Option<Resize> {
    if let Some(resize) = &opts.resize
        && (resize.width.is_some() || resize.height.is_some() || resize.percent.is_some())
    {
        return Some(resize.clone());
    }
    if opts.max_width.is_some() || opts.max_height.is_some() {
        return Some(Resize {
            width: opts.max_width,
            height: opts.max_height,
            ..Default::default()
        });
    }
    None
}

fn apply_crop(img: DynamicImage, crop: &Crop) -> DynamicImage {
    let (w, h) = (img.width() as f64, img.height() as f64);
    let rect = if let Some(ratio) = crop.aspect_ratio.filter(|r| r.is_finite() && *r > 0.0) {
        // Largest centred rectangle with the requested aspect ratio.
        let (cw, ch) = if w / h > ratio {
            (h * ratio, h)
        } else {
            (w, w / ratio)
        };
        ((w - cw) / 2.0, (h - ch) / 2.0, cw, ch)
    } else {
        let frac = |v: Option<f64>, default: f64| {
            v.filter(|v| v.is_finite())
                .unwrap_or(default)
                .clamp(0.0, 1.0)
        };
        let x = frac(crop.x, 0.0);
        let y = frac(crop.y, 0.0);
        let cw = frac(crop.width, 1.0).min(1.0 - x);
        let ch = frac(crop.height, 1.0).min(1.0 - y);
        (x * w, y * h, cw * w, ch * h)
    };
    let x = rect.0.round() as u32;
    let y = rect.1.round() as u32;
    let cw = (rect.2.round() as u32).clamp(1, img.width() - x.min(img.width() - 1));
    let ch = (rect.3.round() as u32).clamp(1, img.height() - y.min(img.height() - 1));
    if x == 0 && y == 0 && cw == img.width() && ch == img.height() {
        return img;
    }
    img.crop_imm(x, y, cw, ch)
}

/// Output size for `resize` applied to a `w`×`h` image.
pub fn target_size(w: u32, h: u32, resize: &Resize) -> (u32, u32) {
    let (fw, fh) = (w as f64, h as f64);
    let (tw, th) = match (resize.width, resize.height) {
        (None, None) => {
            let p = resize.percent.unwrap_or(100.0).clamp(1.0, 1000.0) as f64 / 100.0;
            (fw * p, fh * p)
        }
        (Some(tw), None) => (tw as f64, fh * tw as f64 / fw),
        (None, Some(th)) => (fw * th as f64 / fh, th as f64),
        (Some(tw), Some(th)) => match resize.mode {
            ResizeMode::Stretch => (tw as f64, th as f64),
            ResizeMode::Fit => {
                let s = (tw as f64 / fw).min(th as f64 / fh);
                (fw * s, fh * s)
            }
            ResizeMode::Fill => {
                let s = (tw as f64 / fw).max(th as f64 / fh);
                (fw * s, fh * s)
            }
        },
    };
    let (mut tw, mut th) = (tw.round().max(1.0), th.round().max(1.0));
    if !resize.upscale && (tw > fw || th > fh) && resize.mode != ResizeMode::Stretch {
        let s = (fw / tw).min(fh / th);
        tw = (tw * s).round().max(1.0);
        th = (th * s).round().max(1.0);
    }
    (tw as u32, th as u32)
}

fn apply_resize(img: DynamicImage, resize: &Resize) -> DynamicImage {
    let (w, h) = (img.width(), img.height());
    let (tw, th) = target_size(w, h, resize);
    let mut out = if (tw, th) == (w, h) {
        img
    } else {
        // Lanczos3 for downscaling quality; CatmullRom is visually equivalent
        // when enlarging and noticeably faster.
        let filter = if tw < w {
            FilterType::Lanczos3
        } else {
            FilterType::CatmullRom
        };
        img.resize_exact(tw, th, filter)
    };
    if resize.mode == ResizeMode::Fill
        && let (Some(bw), Some(bh)) = (resize.width, resize.height)
    {
        let (bw, bh) = (bw.min(out.width()), bh.min(out.height()));
        if (bw, bh) != (out.width(), out.height()) {
            let x = (out.width() - bw) / 2;
            let y = (out.height() - bh) / 2;
            out = out.crop_imm(x, y, bw, bh);
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    fn r(width: Option<u32>, height: Option<u32>, mode: ResizeMode) -> Resize {
        Resize {
            width,
            height,
            percent: None,
            mode,
            upscale: false,
        }
    }

    #[test]
    fn fit_keeps_aspect() {
        assert_eq!(
            target_size(4000, 3000, &r(Some(1920), Some(1080), ResizeMode::Fit)),
            (1440, 1080)
        );
        assert_eq!(
            target_size(4000, 3000, &r(Some(1000), None, ResizeMode::Fit)),
            (1000, 750)
        );
    }

    #[test]
    fn no_upscale_by_default() {
        assert_eq!(
            target_size(800, 600, &r(Some(1600), None, ResizeMode::Fit)),
            (800, 600)
        );
    }

    #[test]
    fn percent() {
        let p = Resize {
            percent: Some(50.0),
            ..Default::default()
        };
        assert_eq!(target_size(801, 600, &p), (401, 300));
    }
}
