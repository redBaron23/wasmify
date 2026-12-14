//! SVG → RGBA rasterizer (resvg). Kept out of the main image module because
//! the SVG/text stack is ~1.8 MB of wasm that only SVG conversions need.

use std::cell::RefCell;
use std::sync::Arc;

use resvg::{tiny_skia, usvg};
use wasm_bindgen::prelude::*;

/// SVGs without any size information are rendered this large.
const DEFAULT_SIZE: f32 = 1024.0;
/// Largest raster we create (keeps RGBA well inside wasm32 memory).
const MAX_PIXELS: u64 = 120_000_000;

thread_local! {
    static FONTS: RefCell<Vec<Arc<Vec<u8>>>> = const { RefCell::new(Vec::new()) };
}

#[wasm_bindgen(start)]
pub fn start() {
    console_error_panic_hook::set_once();
}

/// Registers a TrueType/OpenType font for `<text>`.
#[wasm_bindgen]
pub fn register_font(data: Vec<u8>) {
    FONTS.with(|f| f.borrow_mut().push(Arc::new(data)));
}

/// True when the SVG has text and no font has been registered yet.
#[wasm_bindgen]
pub fn needs_fonts(svg: &[u8]) -> bool {
    FONTS.with(|f| f.borrow().is_empty()) && {
        let text = String::from_utf8_lossy(svg);
        text.contains("<text") || text.contains(":text")
    }
}

#[wasm_bindgen]
pub struct Raster {
    rgba: Vec<u8>,
    pub width: u32,
    pub height: u32,
}

#[wasm_bindgen]
impl Raster {
    /// Unpremultiplied RGBA8 (the raster is consumed).
    pub fn into_rgba(self) -> Vec<u8> {
        self.rgba
    }
}

fn font_database() -> usvg::fontdb::Database {
    let mut db = usvg::fontdb::Database::new();
    FONTS.with(|fonts| {
        for data in fonts.borrow().iter() {
            db.load_font_source(usvg::fontdb::Source::Binary(data.clone()));
        }
    });
    // CSS generic families → bundled Liberation fonts (metric-compatible
    // with Arial/Helvetica, Times New Roman and Courier New).
    db.set_sans_serif_family("Liberation Sans");
    db.set_serif_family("Liberation Serif");
    db.set_monospace_family("Liberation Mono");
    db.set_cursive_family("Liberation Sans");
    db.set_fantasy_family("Liberation Sans");
    db
}

/// Renders `svg`. With `width` and/or `height` the drawing is scaled to fit
/// (or, with `cover`, to cover) that box; otherwise `scale` × intrinsic size.
#[wasm_bindgen]
pub fn render(
    svg: &[u8],
    width: Option<u32>,
    height: Option<u32>,
    scale: Option<f32>,
    cover: bool,
) -> Result<Raster, JsError> {
    let options = usvg::Options {
        default_size: usvg::Size::from_wh(DEFAULT_SIZE, DEFAULT_SIZE).unwrap(),
        // Browsers default to a serif face.
        font_family: "Liberation Serif".into(),
        ..Default::default()
    };
    let resolver = usvg::FontdbResolver::new(font_database);
    let resolvers = usvg::Resolvers {
        font: &resolver,
        ..Default::default()
    };
    let tree = usvg::Tree::from_data(svg, &options, &resolvers)
        .map_err(|e| JsError::new(&format!("Error decoding image: invalid SVG ({e})")))?;

    let size = tree.size();
    let (sw, sh) = (size.width(), size.height());
    let s = match (width, height) {
        (Some(w), Some(h)) => {
            let (fx, fy) = (w as f32 / sw, h as f32 / sh);
            if cover { fx.max(fy) } else { fx.min(fy) }
        }
        (Some(w), None) => w as f32 / sw,
        (None, Some(h)) => h as f32 / sh,
        (None, None) => scale.unwrap_or(1.0),
    };
    let (w, h) = (
        (sw * s).round().max(1.0) as u32,
        (sh * s).round().max(1.0) as u32,
    );
    if (w as u64) * (h as u64) > MAX_PIXELS {
        return Err(JsError::new(
            "This image is too large to process in the browser",
        ));
    }
    let mut pixmap = tiny_skia::Pixmap::new(w, h)
        .ok_or_else(|| JsError::new("This image is too large to process in the browser"))?;
    let transform = tiny_skia::Transform::from_scale(w as f32 / sw, h as f32 / sh);
    resvg::render(&tree, transform, &mut pixmap.as_mut());

    // tiny-skia stores premultiplied alpha.
    let mut rgba = pixmap.take();
    for px in rgba.as_chunks_mut::<4>().0 {
        let a = px[3] as u32;
        if a != 0 && a != 255 {
            for c in &mut px[..3] {
                *c = ((*c as u32 * 255 + a / 2) / a).min(255) as u8;
            }
        }
    }
    Ok(Raster {
        rgba,
        width: w,
        height: h,
    })
}
