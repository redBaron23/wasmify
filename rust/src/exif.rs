//! Minimal EXIF (TIFF structure) helpers.

const ORIENTATION_TAG: u16 = 0x0112;

/// Removes a leading `Exif\0\0` APP1 header if present.
pub fn tiff_payload(exif: &[u8]) -> &[u8] {
    exif.strip_prefix(b"Exif\0\0").unwrap_or(exif)
}

/// Reads the EXIF orientation (1–8), if any.
#[cfg(test)]
pub fn orientation(exif: &[u8]) -> Option<u16> {
    let tiff = tiff_payload(exif);
    let (big, ifd) = header(tiff)?;
    let (_, value) = find_entry(tiff, big, ifd, ORIENTATION_TAG)?;
    Some(value)
}

/// Returns a copy of `exif` with the orientation set to 1 (upright), since
/// rotation has already been applied to the pixels.
pub fn reset_orientation(exif: &[u8]) -> Vec<u8> {
    let mut out = tiff_payload(exif).to_vec();
    if let Some((big, ifd)) = header(&out)
        && let Some((offset, _)) = find_entry(&out, big, ifd, ORIENTATION_TAG)
    {
        let value_at = offset + 8;
        let bytes = if big {
            1u16.to_be_bytes()
        } else {
            1u16.to_le_bytes()
        };
        out[value_at..value_at + 2].copy_from_slice(&bytes);
    }
    out
}

fn header(tiff: &[u8]) -> Option<(bool, usize)> {
    let big = match tiff.get(0..4)? {
        b"MM\0*" => true,
        b"II*\0" => false,
        _ => return None,
    };
    Some((big, read_u32(tiff, 4, big)? as usize))
}

/// Finds `tag` in the IFD at `ifd`; returns (entry offset, SHORT value).
fn find_entry(tiff: &[u8], big: bool, ifd: usize, tag: u16) -> Option<(usize, u16)> {
    let count = read_u16(tiff, ifd, big)? as usize;
    (0..count).find_map(|i| {
        let entry = ifd + 2 + i * 12;
        if read_u16(tiff, entry, big)? != tag {
            return None;
        }
        Some((entry, read_u16(tiff, entry + 8, big)?))
    })
}

fn read_u16(b: &[u8], at: usize, big: bool) -> Option<u16> {
    let s: [u8; 2] = b.get(at..at + 2)?.try_into().ok()?;
    Some(if big {
        u16::from_be_bytes(s)
    } else {
        u16::from_le_bytes(s)
    })
}

fn read_u32(b: &[u8], at: usize, big: bool) -> Option<u32> {
    let s: [u8; 4] = b.get(at..at + 4)?.try_into().ok()?;
    Some(if big {
        u32::from_be_bytes(s)
    } else {
        u32::from_le_bytes(s)
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resets_little_endian_orientation() {
        // II*\0, IFD at 8, 1 entry: tag 0x0112 SHORT count 1 value 6
        let mut exif = b"II*\0\x08\0\0\0\x01\0\x12\x01\x03\0\x01\0\0\0\x06\0\0\0\0\0\0\0".to_vec();
        assert_eq!(orientation(&exif), Some(6));
        exif = reset_orientation(&exif);
        assert_eq!(orientation(&exif), Some(1));
    }
}
