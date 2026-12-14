//! Native CLI for testing the pipeline:
//! cargo run --release --example convert -- <input> <output> '<options json>'
use std::time::Instant;

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let [_, input, output, opts] = &args[..] else {
        eprintln!("usage: convert <input> <output> '<options json>'");
        std::process::exit(2);
    };
    let opts: media_converter::Options = serde_json::from_str(opts).expect("options");
    let data = std::fs::read(input).expect("read input");
    let t = Instant::now();
    let (bytes, w, h, q) = media_converter::process_bytes(&data, &opts).expect("process");
    eprintln!(
        "{input} -> {output}: {w}x{h} q{q} {} bytes in {:?}",
        bytes.len(),
        t.elapsed()
    );
    std::fs::write(output, bytes).expect("write output");
}
