//! Options accepted from JavaScript. Unknown keys (video-only settings, etc.)
//! are ignored so the UI can pass its settings object straight through.

use serde::Deserialize;

#[derive(Deserialize, Debug, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Options {
    /// Output format id: jpg, png, webp, avif, gif, bmp, tiff, ico.
    pub format: String,
    /// 1–100 for lossy formats (JPEG, WebP, AVIF) and GIF palette effort.
    /// WebP at 100 is encoded losslessly.
    #[serde(default = "default_quality")]
    pub quality: u8,
    /// Compress to at most this many bytes (lossy formats only). The encoder
    /// searches for the highest quality that fits, never above `quality`.
    pub target_size: Option<u64>,

    /// Legacy bounding box: scale down (never up) to fit.
    pub max_width: Option<u32>,
    pub max_height: Option<u32>,
    pub resize: Option<Resize>,
    pub crop: Option<Crop>,
    /// Clockwise rotation in degrees: 0, 90, 180 or 270.
    #[serde(default)]
    pub rotate: u16,
    #[serde(default)]
    pub flip_horizontal: bool,
    #[serde(default)]
    pub flip_vertical: bool,

    /// Drop EXIF/XMP (camera, GPS, dates…). ICC colour profiles are kept so
    /// colours stay correct. EXIF orientation is always applied to pixels.
    #[serde(default = "default_true")]
    pub strip_metadata: bool,
}

#[derive(Deserialize, Debug, Clone, Default)]
#[serde(rename_all = "camelCase")]
pub struct Resize {
    pub width: Option<u32>,
    pub height: Option<u32>,
    /// Scale factor in percent (e.g. 50). Ignored when width/height are set.
    pub percent: Option<f32>,
    #[serde(default)]
    pub mode: ResizeMode,
    /// Allow making the image larger than the source.
    #[serde(default)]
    pub upscale: bool,
}

#[derive(Deserialize, Debug, Clone, Copy, Default, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum ResizeMode {
    /// Keep aspect ratio, fit inside width × height.
    #[default]
    Fit,
    /// Keep aspect ratio, cover width × height and crop the overflow.
    Fill,
    /// Ignore aspect ratio.
    Stretch,
}

/// Either a centred crop to an aspect ratio, or an explicit rectangle given
/// as fractions (0–1) of the image after rotation, so the same crop can be
/// applied to a batch of images of different sizes.
#[derive(Deserialize, Debug, Clone, Default)]
#[serde(rename_all = "camelCase")]
pub struct Crop {
    /// width / height, e.g. 16/9.
    pub aspect_ratio: Option<f64>,
    pub x: Option<f64>,
    pub y: Option<f64>,
    pub width: Option<f64>,
    pub height: Option<f64>,
}

fn default_quality() -> u8 {
    80
}

fn default_true() -> bool {
    true
}

impl Options {
    pub fn format(&self) -> String {
        match self.format.to_ascii_lowercase().as_str() {
            "jpeg" | "jfif" => "jpg".into(),
            "tif" => "tiff".into(),
            other => other.into(),
        }
    }
}
