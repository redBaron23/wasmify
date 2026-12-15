/**
 * Site copy (server-rendered pages) for every locale.
 *
 * The converter UI has its own, client-side messages in
 * src/i18n/converter-messages.ts so this file never reaches the browser.
 */
import { MEDIA_KINDS, type MediaKind } from "@/config/formats";
import type { Locale } from "./config";

const en = {
  meta: {
    homeTitle: "Free Image, Video & Audio Converter — Private, In Your Browser | Wasmify",
    homeDescription:
      "Convert images (JPG, PNG, WebP, AVIF, HEIC, GIF…) videos (MP4, WebM, MOV, MKV…) and audio (MP3, WAV, FLAC, M4A…) for free, directly in your browser. Nothing is uploaded: files are converted on your device with WebAssembly.",
    ogAlt: "Wasmify — private image, video and audio converter that runs in your browser",
  },
  nav: {
    skip: "Skip to content",
    convert: "Convert",
    formats: "Formats",
    howItWorks: "How it works",
    faq: "FAQ",
    language: "Language",
    github: "Wasmify on GitHub",
    githubTitle: "View source on GitHub",
    home: "Wasmify home",
  },
  kinds: {
    image: { singular: "image", plural: "images", title: "Images" },
    video: { singular: "video", plural: "videos", title: "Videos" },
    audio: { singular: "audio file", plural: "audio files", title: "Audio" },
  } as Record<string, { singular: string; plural: string; title: string }>,
  home: {
    badge: "Runs 100% in your browser",
    h1a: "Convert images, videos & audio",
    h1b: "without uploading them",
    subtitle:
      "Drop your files, pick a format, download. Everything happens on your device, so it's private, fast and free.",
    valueProps: [
      { title: "Private", text: "Files never leave your device" },
      { title: "Fast", text: "Native-speed WebAssembly" },
      { title: "Free", text: "No sign-up, no watermarks" },
    ],
    whatTitle: "What is Wasmify?",
    whatText:
      "Wasmify is a free, open-source file converter that runs entirely in your web browser. It converts images with a Rust image encoder compiled to WebAssembly, and videos and audio with ffmpeg compiled to WebAssembly, so your files are processed on your own device and never uploaded to a server.",
    formatsTitle: "Supported formats",
    formatsText: "Drop any of these in, get any of these out.",
    convertFrom: "Convert from",
    convertTo: "Convert to",
    allFormats: "See all formats and conversions",
    popularTitle: "Popular conversions",
    popularText: "Each conversion has its own page with tips and answers.",
    faqTitle: "Questions & answers",
    faqSubtitle: "The short version: your files stay yours.",
    faq: [
      {
        q: "Are my files uploaded anywhere?",
        a: "No. Wasmify runs entirely in your browser using WebAssembly. Your files are read and converted on your own device and never sent to a server — you can even disconnect from the internet once the page has loaded.",
      },
      {
        q: "Is Wasmify free?",
        a: "Yes. Wasmify is free and open source, with no sign-up, no watermarks and no limits on the number of files.",
      },
      {
        q: "Can I convert several files at once?",
        a: "Yes. Drop or paste as many files as you like, choose an output format for each type (images, videos, audio), then download them one by one or all together as a .zip.",
      },
      {
        q: "Why does the first video take longer?",
        a: "In modern browsers (Chrome, Edge, Firefox, recent Safari…) MP4, WebM and MOV videos are converted with the browser's own hardware-accelerated encoders (WebCodecs), which start right away. GIFs, audio extraction and codecs the browser can't handle use ffmpeg compiled to WebAssembly: the first time, your browser downloads it (about 30 MB); after that it's cached and starts instantly.",
      },
      {
        q: "Is there a file size limit?",
        a: "There's no artificial limit. With WebCodecs, videos are streamed frame by frame, so even long or 4K videos use a steady amount of memory. On the ffmpeg.wasm fallback, very large videos depend on how much memory your browser can use: if the encoder crashes or runs out of memory, Wasmify automatically retries in a lighter mode (lower resolution or frame rate) and tells you what it changed.",
      },
      {
        q: "Can I open iPhone HEIC photos?",
        a: "Yes. Drop HEIC/HEIF photos straight from your iPhone and convert them to JPG, PNG, WebP or any other supported image format.",
      },
    ],
  },
  footer: {
    builtWith: "Built with Next.js, Rust & WebAssembly by",
    source: "Open source on GitHub",
    explore: "Explore",
    privacy: "Privacy: nothing is uploaded",
  },
  breadcrumbHome: "Home",
  howItWorks: {
    title: "How Wasmify works: private, local file conversion with WebAssembly",
    metaTitle: "How It Works & Privacy — Local Conversion with WebAssembly | Wasmify",
    metaDescription:
      "Wasmify converts images, videos and audio inside your browser with WebAssembly (Rust and ffmpeg). Files are never uploaded. Learn how local processing works and why it's private.",
    lead: "Short answer: Wasmify never uploads your files. The page downloads the conversion code once, and your browser runs it on your own device with WebAssembly. Your images, videos and audio stay in your computer's or phone's memory from the moment you drop them until you download the result.",
    sections: [
      {
        id: "local",
        title: "Where are my files processed?",
        answer: "On your device. There is no upload step and no conversion server.",
        body: [
          "When you drop a file, the browser reads it locally with the File API. The converter runs inside the page (in a Web Worker for images, and with the browser's WebCodecs encoders or ffmpeg.wasm for video), produces the new file in memory and hands it to you as a download.",
          "Because nothing is sent over the network, conversion works offline once the page has loaded, and the speed depends on your device rather than on an internet connection.",
        ],
      },
      {
        id: "webassembly",
        title: "What is WebAssembly?",
        answer:
          "WebAssembly (Wasm) is a W3C standard that lets browsers run compiled code from languages like Rust and C at near-native speed, inside the same security sandbox as JavaScript.",
        body: [
          "Wasmify's image engine is written in Rust (the open-source `image` crate, libwebp, rav1e, resvg and a pure-Rust HEIC decoder) and compiled to WebAssembly, so iPhone HEIC photos and SVGs are decoded in Rust too. Only AVIF input is decoded by the browser first.",
          "Videos are converted with WebCodecs, the browser's built-in (often hardware-accelerated) video and audio codecs, with the open-source Mediabunny library reading and writing MP4, MOV and WebM files: MP4/MOV get H.264 + AAC, WebM gets VP9 (or VP8/AV1) + Opus. When the browser lacks a codec, and for animated GIF and audio, Wasmify uses ffmpeg.wasm, the FFmpeg multimedia toolkit compiled to WebAssembly. It produces MP4 (H.264 + AAC), WebM (VP8 + Opus), MOV and GIF video, and MP3, M4A (AAC), OGG (Vorbis), Opus, WAV and FLAC audio — including audio extracted from videos.",
        ],
      },
      {
        id: "privacy",
        title: "Is it really private?",
        answer:
          "Yes. Wasmify has no accounts, no file storage and no server-side processing, so there's nothing to leak or retain.",
        body: [
          "You can verify it yourself: open your browser's developer tools, go to the Network tab and convert a file — no request carries your file. The full source code is public on GitHub.",
          "The only downloads are the app itself and, when a video or audio file needs it, the ffmpeg.wasm engine (about 30 MB), which your browser then caches.",
        ],
      },
      {
        id: "performance",
        title: "How fast is it, and what are the limits?",
        answer:
          "Images usually convert in well under a second. Videos converted with WebCodecs often finish faster than real time (a 12-second 1080p phone clip takes a few seconds); with the ffmpeg.wasm fallback, video takes roughly as long as a lightweight desktop encoder on the same machine.",
        body: [
          "On the ffmpeg.wasm fallback, big videos (several hundred MB or 4K) can exceed the memory a browser tab is allowed to use. Wasmify then retries automatically at a lower resolution or frame rate and tells you; if it still fails, try a shorter clip.",
          "Wasmify doesn't load any conversion code until you start converting, so the page itself stays light and fast.",
        ],
      },
    ],
    stepsTitle: "Converting a file, step by step",
    steps: [
      "Drop, browse or paste one or more images, videos or audio files onto the converter.",
      "Choose the output format (and optional quality, resolution, frame rate, bitrate or trim).",
      "Click Convert. Your browser converts each file locally with WebAssembly.",
      "Download the files one by one or all together as a .zip.",
    ],
  },
  formatsPage: {
    title: "Supported formats and conversions",
    metaTitle: "Supported Formats — Every Image, Video & Audio Conversion | Wasmify",
    metaDescription:
      "Every format Wasmify converts in your browser: JPG, PNG, WebP, AVIF, HEIC, GIF, SVG, TIFF, ICO, MP4, WebM, MOV, MKV, AVI, MP3, WAV, FLAC, M4A, OGG, Opus and more, with a page for each conversion.",
    lead: (inputs: number, outputs: number, pairs: number) =>
      `Wasmify reads ${inputs} input formats and writes ${outputs} output formats, for a total of ${pairs} supported conversions. Every conversion runs locally in your browser.`,
    inputs: "Input formats",
    outputs: "Output formats",
    format: "Format",
    extensions: "Extensions",
    type: "Type",
    about: "About",
    conversionsFrom: (label: string) => `Convert ${label} to…`,
    allConversions: "All conversions",
  },
  pair: {
    convertNow: "Convert now",
    aboutTitle: (label: string) => `What is ${label}?`,
    whenTitle: (from: string, to: string) => `When should you convert ${from} to ${to}?`,
    notesTitle: "Good to know",
    compareTitle: (from: string, to: string) => `${from} vs ${to}`,
    howTitle: (from: string, to: string) => `How to convert ${from} to ${to}`,
    faqTitle: "Frequently asked questions",
    relatedTitle: "Related conversions",
    property: "Property",
    bestFor: "Best for",
    drawbacks: "Drawbacks",
  },
  notFound: {
    title: "Page not found",
    text: "This page doesn't exist. You can still convert files from the home page.",
    back: "Go to the converter",
  },
};

export type Dictionary = typeof en;

const es: Dictionary = {
  meta: {
    homeTitle: "Conversor de imágenes, videos y audio gratis — Privado, en tu navegador | Wasmify",
    homeDescription:
      "Convertí imágenes (JPG, PNG, WebP, AVIF, HEIC, GIF…) videos (MP4, WebM, MOV, MKV…) y audio (MP3, WAV, FLAC, M4A…) gratis, directamente en tu navegador. No se sube nada: los archivos se convierten en tu dispositivo con WebAssembly.",
    ogAlt: "Wasmify — conversor privado de imágenes, videos y audio que funciona en tu navegador",
  },
  nav: {
    skip: "Saltar al contenido",
    convert: "Convertir",
    formats: "Formatos",
    howItWorks: "Cómo funciona",
    faq: "Preguntas",
    language: "Idioma",
    github: "Wasmify en GitHub",
    githubTitle: "Ver el código en GitHub",
    home: "Inicio de Wasmify",
  },
  kinds: {
    image: { singular: "imagen", plural: "imágenes", title: "Imágenes" },
    video: { singular: "video", plural: "videos", title: "Videos" },
    audio: { singular: "audio", plural: "audios", title: "Audio" },
  },
  home: {
    badge: "Funciona 100 % en tu navegador",
    h1a: "Convertí imágenes, videos y audio",
    h1b: "sin subirlos a ningún lado",
    subtitle:
      "Soltá tus archivos, elegí un formato y descargá. Todo pasa en tu dispositivo: es privado, rápido y gratis.",
    valueProps: [
      { title: "Privado", text: "Tus archivos no salen de tu dispositivo" },
      { title: "Rápido", text: "WebAssembly a velocidad nativa" },
      { title: "Gratis", text: "Sin registro ni marcas de agua" },
    ],
    whatTitle: "¿Qué es Wasmify?",
    whatText:
      "Wasmify es un conversor de archivos gratuito y de código abierto que funciona por completo en tu navegador. Convierte imágenes con un codificador escrito en Rust y compilado a WebAssembly, y videos y audio con ffmpeg compilado a WebAssembly, así que tus archivos se procesan en tu propio dispositivo y nunca se suben a un servidor.",
    formatsTitle: "Formatos compatibles",
    formatsText: "Soltá cualquiera de estos y obtené cualquiera de estos.",
    convertFrom: "Convertir desde",
    convertTo: "Convertir a",
    allFormats: "Ver todos los formatos y conversiones",
    popularTitle: "Conversiones populares",
    popularText: "Cada conversión tiene su propia página con consejos y respuestas.",
    faqTitle: "Preguntas frecuentes",
    faqSubtitle: "En resumen: tus archivos son tuyos.",
    faq: [
      {
        q: "¿Mis archivos se suben a algún lado?",
        a: "No. Wasmify funciona por completo en tu navegador con WebAssembly. Tus archivos se leen y se convierten en tu propio dispositivo y nunca se envían a un servidor; incluso podés desconectarte de internet una vez que cargó la página.",
      },
      {
        q: "¿Wasmify es gratis?",
        a: "Sí. Wasmify es gratuito y de código abierto, sin registro, sin marcas de agua y sin límite de archivos.",
      },
      {
        q: "¿Puedo convertir varios archivos a la vez?",
        a: "Sí. Soltá o pegá todos los archivos que quieras, elegí un formato de salida para cada tipo (imágenes, videos, audio) y descargalos de a uno o todos juntos en un .zip.",
      },
      {
        q: "¿Por qué el primer video tarda más?",
        a: "En los navegadores modernos (Chrome, Edge, Firefox, recent Safari…) los videos MP4, WebM y MOV se convierten con los codificadores del propio navegador, acelerados por hardware (WebCodecs), que arrancan al instante. Los GIF, la extracción de audio y los códecs que el navegador no soporta usan ffmpeg compilado a WebAssembly: la primera vez el navegador lo descarga (unos 30 MB); después queda en caché y arranca al instante.",
      },
      {
        q: "¿Hay un límite de tamaño?",
        a: "No hay un límite artificial. Con WebCodecs los videos se procesan cuadro por cuadro, así que incluso los largos o en 4K usan una cantidad de memoria estable. Con ffmpeg.wasm, los videos muy grandes dependen de cuánta memoria pueda usar tu navegador: si el codificador falla o se queda sin memoria, Wasmify reintenta automáticamente en modo liviano (menor resolución o cuadros por segundo) y te avisa qué cambió.",
      },
      {
        q: "¿Puedo abrir fotos HEIC del iPhone?",
        a: "Sí. Soltá las fotos HEIC/HEIF de tu iPhone y convertilas a JPG, PNG, WebP o cualquier otro formato de imagen compatible.",
      },
    ],
  },
  footer: {
    builtWith: "Hecho con Next.js, Rust y WebAssembly por",
    source: "Código abierto en GitHub",
    explore: "Explorar",
    privacy: "Privacidad: no se sube nada",
  },
  breadcrumbHome: "Inicio",
  howItWorks: {
    title: "Cómo funciona Wasmify: conversión privada y local con WebAssembly",
    metaTitle: "Cómo funciona y privacidad — Conversión local con WebAssembly | Wasmify",
    metaDescription:
      "Wasmify convierte imágenes, videos y audio dentro de tu navegador con WebAssembly (Rust y ffmpeg). Los archivos nunca se suben. Conocé cómo funciona el procesamiento local y por qué es privado.",
    lead: "Respuesta corta: Wasmify nunca sube tus archivos. La página descarga una vez el código de conversión y tu navegador lo ejecuta en tu propio dispositivo con WebAssembly. Tus imágenes, videos y audios se quedan en la memoria de tu computadora o teléfono desde que los soltás hasta que descargás el resultado.",
    sections: [
      {
        id: "local",
        title: "¿Dónde se procesan mis archivos?",
        answer: "En tu dispositivo. No hay paso de subida ni servidor de conversión.",
        body: [
          "Cuando soltás un archivo, el navegador lo lee localmente con la File API. El conversor corre dentro de la página (en un Web Worker para imágenes, y con los codificadores WebCodecs del navegador o ffmpeg.wasm para video), genera el archivo nuevo en memoria y te lo entrega como descarga.",
          "Como no se envía nada por la red, la conversión funciona sin conexión una vez cargada la página, y la velocidad depende de tu dispositivo y no de tu internet.",
        ],
      },
      {
        id: "webassembly",
        title: "¿Qué es WebAssembly?",
        answer:
          "WebAssembly (Wasm) es un estándar del W3C que permite a los navegadores ejecutar código compilado de lenguajes como Rust y C a velocidad casi nativa, dentro del mismo entorno aislado (sandbox) que JavaScript.",
        body: [
          "El motor de imágenes de Wasmify está escrito en Rust (la librería de código abierto `image`, libwebp, rav1e, resvg y un decodificador HEIC en Rust puro) y compilado a WebAssembly, así que las fotos HEIC del iPhone y los SVG también se decodifican en Rust. Solo los AVIF de entrada los decodifica primero el navegador.",
          "Los videos se convierten con WebCodecs, los códecs de video y audio integrados en el navegador (muchas veces acelerados por hardware), con la biblioteca de código abierto Mediabunny para leer y escribir MP4, MOV y WebM: MP4/MOV usan H.264 + AAC y WebM usa VP9 (o VP8/AV1) + Opus. Cuando al navegador le falta un códec, y para GIF animado y audio, Wasmify usa ffmpeg.wasm, el kit multimedia FFmpeg compilado a WebAssembly. Genera video MP4 (H.264 + AAC), WebM (VP8 + Opus), MOV y GIF, y audio MP3, M4A (AAC), OGG (Vorbis), Opus, WAV y FLAC, incluido el audio extraído de videos.",
        ],
      },
      {
        id: "privacy",
        title: "¿Es realmente privado?",
        answer:
          "Sí. Wasmify no tiene cuentas, ni almacenamiento de archivos, ni procesamiento en servidores, así que no hay nada que se pueda filtrar o guardar.",
        body: [
          "Podés comprobarlo vos mismo: abrí las herramientas de desarrollo del navegador, andá a la pestaña Red (Network) y convertí un archivo: ninguna solicitud lleva tu archivo. Todo el código fuente es público en GitHub.",
          "Lo único que se descarga es la propia app y, cuando un video o un audio lo necesita, el motor ffmpeg.wasm (unos 30 MB), que luego queda en la caché del navegador.",
        ],
      },
      {
        id: "performance",
        title: "¿Qué tan rápido es y qué límites tiene?",
        answer:
          "Las imágenes suelen convertirse en menos de un segundo. Los videos convertidos con WebCodecs muchas veces terminan más rápido que su duración (un clip de celular de 12 segundos en 1080p tarda unos pocos segundos); con ffmpeg.wasm, el video tarda más o menos lo que un codificador liviano de escritorio en la misma máquina.",
        body: [
          "Con ffmpeg.wasm, los videos grandes (varios cientos de MB o 4K) pueden superar la memoria que el navegador le permite usar a una pestaña. Wasmify entonces reintenta automáticamente con menor resolución o cuadros por segundo y te avisa; si aun así falla, probá con un clip más corto.",
          "Wasmify no carga ningún código de conversión hasta que empezás a convertir, así que la página en sí es liviana y rápida.",
        ],
      },
    ],
    stepsTitle: "Convertir un archivo, paso a paso",
    steps: [
      "Soltá, buscá o pegá una o más imágenes, videos o audios en el conversor.",
      "Elegí el formato de salida (y, si querés, la calidad, la resolución, los cuadros por segundo, el bitrate o un recorte).",
      "Hacé clic en Convertir. Tu navegador convierte cada archivo localmente con WebAssembly.",
      "Descargá los archivos de a uno o todos juntos en un .zip.",
    ],
  },
  formatsPage: {
    title: "Formatos y conversiones compatibles",
    metaTitle: "Formatos compatibles — Todas las conversiones de imagen, video y audio | Wasmify",
    metaDescription:
      "Todos los formatos que Wasmify convierte en tu navegador: JPG, PNG, WebP, AVIF, HEIC, GIF, SVG, TIFF, ICO, MP4, WebM, MOV, MKV, AVI, MP3, WAV, FLAC, M4A, OGG, Opus y más, con una página para cada conversión.",
    lead: (inputs: number, outputs: number, pairs: number) =>
      `Wasmify lee ${inputs} formatos de entrada y genera ${outputs} formatos de salida, en total ${pairs} conversiones compatibles. Todas se hacen localmente en tu navegador.`,
    inputs: "Formatos de entrada",
    outputs: "Formatos de salida",
    format: "Formato",
    extensions: "Extensiones",
    type: "Tipo",
    about: "Descripción",
    conversionsFrom: (label: string) => `Convertir ${label} a…`,
    allConversions: "Todas las conversiones",
  },
  pair: {
    convertNow: "Convertir ahora",
    aboutTitle: (label: string) => `¿Qué es ${label}?`,
    whenTitle: (from: string, to: string) => `¿Cuándo conviene pasar de ${from} a ${to}?`,
    notesTitle: "Para tener en cuenta",
    compareTitle: (from: string, to: string) => `${from} vs ${to}`,
    howTitle: (from: string, to: string) => `Cómo convertir ${from} a ${to}`,
    faqTitle: "Preguntas frecuentes",
    relatedTitle: "Conversiones relacionadas",
    property: "Característica",
    bestFor: "Ideal para",
    drawbacks: "Desventajas",
  },
  notFound: {
    title: "Página no encontrada",
    text: "Esta página no existe. Igual podés convertir archivos desde el inicio.",
    back: "Ir al conversor",
  },
};

const DICTIONARIES: Record<Locale, Dictionary> = { en, es };

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}

/** Localized names for a media kind, falling back to formats.ts labels. */
export function kindNames(locale: Locale, kind: MediaKind) {
  const known = DICTIONARIES[locale].kinds[kind];
  if (known) return known;
  const meta = (MEDIA_KINDS as Record<string, { label: string; plural: string }>)[kind];
  return {
    singular: meta?.label.toLowerCase() ?? kind,
    plural: meta?.plural.toLowerCase() ?? kind,
    title: meta?.plural ?? kind,
  };
}
