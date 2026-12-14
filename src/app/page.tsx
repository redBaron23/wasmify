import { Film, ImageIcon, Lock, Music, Sparkles, Zap } from "lucide-react";
import { Navbar } from "@/components/navbar";
import { Converter } from "@/components/converter/converter";
import {
  MEDIA_KINDS,
  MediaKind,
  getInputFormats,
  getOutputLabels,
} from "@/config/formats";

const VALUE_PROPS = [
  {
    icon: Lock,
    title: "Private",
    text: "Files never leave your device",
  },
  {
    icon: Zap,
    title: "Fast",
    text: "Native-speed WebAssembly",
  },
  {
    icon: Sparkles,
    title: "Free",
    text: "No sign-up, no watermarks",
  },
];

const FAQ = [
  {
    q: "Are my files uploaded anywhere?",
    a: "No. Wasmify runs entirely in your browser using WebAssembly. Your files are read and converted on your own device and never sent to a server — you can even disconnect from the internet once the page has loaded.",
  },
  {
    q: "Can I convert several files at once?",
    a: "Yes. Drop or paste as many files as you like, choose one output format for images and one for videos, then download them one by one or all together as a .zip.",
  },
  {
    q: "Why does the first video take longer?",
    a: "Video conversion uses ffmpeg compiled to WebAssembly. The first time you convert a video your browser downloads the converter (about 30 MB); after that it's cached and starts instantly.",
  },
  {
    q: "Is there a file size limit?",
    a: "There's no artificial limit, but very large videos depend on how much memory your browser can use. If a conversion fails, try a smaller file or a lower resolution.",
  },
  {
    q: "Can I open iPhone HEIC photos?",
    a: "Yes. Drop HEIC/HEIF photos straight from your iPhone and convert them to JPG, PNG, WebP or any other supported image format.",
  },
];

const KIND_ICONS: Record<MediaKind, typeof ImageIcon> = {
  image: ImageIcon,
  video: Film,
  audio: Music,
};

export default function Home() {
  return (
    <div id="top" className="relative flex min-h-screen flex-col">
      {/* Ambient background */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[640px] overflow-hidden"
      >
        <div className="absolute left-1/2 top-[-280px] h-[560px] w-[900px] -translate-x-1/2 rounded-full bg-primary/15 blur-[120px] dark:bg-primary/20" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--border)/0.5)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border)/0.5)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)]" />
      </div>

      <Navbar />

      <main className="flex-1">
        {/* Hero + converter */}
        <section className="container max-w-5xl pb-16 pt-6 sm:pb-24 sm:pt-16">
          <div className="mx-auto max-w-3xl text-center">
            <p className="inline-flex items-center gap-1.5 rounded-full border bg-background/70 px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm backdrop-blur">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              Runs 100% in your browser
            </p>
            <h1 className="mt-4 text-balance text-[2rem] font-semibold leading-[1.1] tracking-tight sm:mt-5 sm:text-5xl md:text-6xl">
              Convert images & videos{" "}
              <span className="bg-gradient-to-r from-primary to-fuchsia-500 bg-clip-text text-transparent">
                without uploading them
              </span>
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-pretty text-[15px] text-muted-foreground sm:mt-4 sm:text-lg">
              Drop your files, pick a format, download. Everything happens on
              your device, so it&apos;s private, fast and free.
            </p>
          </div>

          <ul className="mx-auto mt-5 flex max-w-3xl flex-wrap items-center justify-center gap-x-4 sm:mt-7 sm:gap-x-6 gap-y-2 text-sm">
            {VALUE_PROPS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span>
                  <span className="font-medium">{title}</span>
                  <span className="hidden text-muted-foreground sm:inline"> · {text}</span>
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-6 sm:mt-10">
            <Converter />
          </div>
        </section>

        {/* Supported formats */}
        <section
          id="formats"
          className="scroll-mt-16 border-t bg-muted/30 py-16 sm:py-20"
          aria-labelledby="formats-title"
        >
          <div className="container max-w-5xl">
            <div className="max-w-xl">
              <h2
                id="formats-title"
                className="text-2xl font-semibold tracking-tight sm:text-3xl"
              >
                Supported formats
              </h2>
              <p className="mt-2 text-muted-foreground">
                Drop any of these in, get any of these out. More formats are on
                the way.
              </p>
            </div>
            <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {(Object.keys(MEDIA_KINDS) as MediaKind[]).map((kind) => {
                const Icon = KIND_ICONS[kind];
                return (
                  <div
                    key={kind}
                    className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Icon className="h-[18px] w-[18px]" />
                      </span>
                      <h3 className="font-semibold">{MEDIA_KINDS[kind].plural}</h3>
                    </div>
                    <dl className="mt-5 space-y-4 text-sm">
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                          Convert from
                        </dt>
                        <dd className="mt-2 flex flex-wrap gap-1.5">
                          {getInputFormats(kind).map((f) => (
                            <span
                              key={f.id}
                              className="rounded-md border bg-background px-2 py-0.5 font-mono text-xs"
                            >
                              {f.label}
                            </span>
                          ))}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                          Convert to
                        </dt>
                        <dd className="mt-2 flex flex-wrap gap-1.5">
                          {getOutputLabels(kind).map((f) => (
                            <span
                              key={f.id}
                              className="rounded-md border border-primary/30 bg-primary/5 px-2 py-0.5 font-mono text-xs text-primary"
                            >
                              {f.label}
                            </span>
                          ))}
                        </dd>
                      </div>
                    </dl>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section
          id="faq"
          className="scroll-mt-16 py-16 sm:py-20"
          aria-labelledby="faq-title"
        >
          <div className="container grid max-w-5xl gap-8 md:grid-cols-[1fr_1.6fr] md:gap-12">
            <div>
              <h2
                id="faq-title"
                className="text-2xl font-semibold tracking-tight sm:text-3xl"
              >
                Questions & answers
              </h2>
              <p className="mt-2 text-muted-foreground">
                The short version: your files stay yours.
              </p>
            </div>
            <div className="divide-y rounded-2xl border bg-card shadow-sm">
              {FAQ.map(({ q, a }) => (
                <details key={q} className="group px-5 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-medium outline-none focus-visible:text-primary sm:text-base">
                    {q}
                    <span
                      aria-hidden
                      className="relative h-4 w-4 shrink-0 text-muted-foreground before:absolute before:left-0 before:top-1/2 before:h-px before:w-4 before:bg-current after:absolute after:left-1/2 after:top-0 after:h-4 after:w-px after:bg-current after:transition-transform group-open:after:scale-y-0"
                    />
                  </summary>
                  <p className="pb-5 text-sm leading-relaxed text-muted-foreground">
                    {a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-8">
        <div className="container flex max-w-5xl flex-col items-center justify-between gap-3 text-sm text-muted-foreground sm:flex-row">
          <p>
            Built with Next.js, Rust & WebAssembly by{" "}
            <a
              href="https://patriciotoledo.ar"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              @redBaron23
            </a>
          </p>
          <a
            href="https://github.com/redBaron23/wasmify"
            target="_blank"
            rel="noopener noreferrer"
            className="underline-offset-4 hover:text-foreground hover:underline"
          >
            Open source on GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
