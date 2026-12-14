/**
 * Factual, citable descriptions of every format, in every locale.
 *
 * Landing pages (/en/png-to-jpg…) compose these facts into page copy, so
 * each pair gets content specific to both of its formats. Keyed by the
 * format id used in src/config/formats.ts. A format without an entry here
 * still gets a landing page (with generic copy built from its kind), but add
 * an entry when you add a format so its pages say something useful.
 *
 * Keep entries factual and short: they're quoted by search engines and AI
 * assistants.
 */
import type { Locale } from "@/i18n/config";

export type Compression = "lossy" | "lossless" | "both" | "none";

export interface FormatFacts {
  /** Full name, e.g. "Portable Network Graphics". */
  fullName: string;
  /** Year introduced. */
  year?: number;
  /** Who created / maintains the format. */
  creator?: string;
  compression: Compression;
  transparency?: boolean;
  animation?: boolean;
  /** Plays/opens almost everywhere (browsers, OSes, apps). */
  universal?: boolean;
  /** Relative file size for typical content: 1 = smallest … 5 = largest. */
  sizeRank?: 1 | 2 | 3 | 4 | 5;
  /** Vector instead of raster (SVG). */
  vector?: boolean;
  /** Has a video track. */
  hasVideo?: boolean;
  /** Audio only. */
  audioOnly?: boolean;
  text: Record<
    Locale,
    {
      /** One or two sentences: what the format is. Starts with a direct answer. */
      summary: string;
      /** What it's best for (short phrases). */
      bestFor: string[];
      /** Main drawbacks (short phrases). */
      drawbacks: string[];
    }
  >;
}

export const FORMAT_FACTS: Record<string, FormatFacts> = {
  // ------------------------------------------------------------------ images
  jpg: {
    fullName: "JPEG (Joint Photographic Experts Group)",
    year: 1992,
    creator: "Joint Photographic Experts Group",
    compression: "lossy",
    transparency: false,
    animation: false,
    universal: true,
    sizeRank: 3,
    text: {
      en: {
        summary:
          "JPG (JPEG) is the most widely used photo format. It uses lossy compression to keep photographs small and opens on virtually every device, browser and app.",
        bestFor: ["photos", "sharing by email or chat", "maximum compatibility"],
        drawbacks: ["no transparency", "quality loss on every re-save", "blurry edges on text and logos"],
      },
      es: {
        summary:
          "JPG (JPEG) es el formato de foto más usado. Usa compresión con pérdida para que las fotografías ocupen poco y se abre en prácticamente cualquier dispositivo, navegador o app.",
        bestFor: ["fotos", "compartir por email o chat", "máxima compatibilidad"],
        drawbacks: ["sin transparencia", "pierde calidad en cada guardado", "bordes borrosos en textos y logos"],
      },
    },
  },
  png: {
    fullName: "Portable Network Graphics",
    year: 1996,
    creator: "W3C / PNG Development Group",
    compression: "lossless",
    transparency: true,
    animation: false,
    universal: true,
    sizeRank: 4,
    text: {
      en: {
        summary:
          "PNG (Portable Network Graphics) is a lossless image format with full alpha transparency. It keeps every pixel exact, which makes it ideal for screenshots, logos and graphics.",
        bestFor: ["screenshots", "logos and icons", "images with transparency", "editing without quality loss"],
        drawbacks: ["large files for photos", "no lossy option"],
      },
      es: {
        summary:
          "PNG (Portable Network Graphics) es un formato de imagen sin pérdida con transparencia completa (canal alfa). Conserva cada píxel exacto, ideal para capturas de pantalla, logos y gráficos.",
        bestFor: ["capturas de pantalla", "logos e íconos", "imágenes con transparencia", "editar sin perder calidad"],
        drawbacks: ["archivos pesados para fotos", "no tiene modo con pérdida"],
      },
    },
  },
  webp: {
    fullName: "WebP",
    year: 2010,
    creator: "Google",
    compression: "both",
    transparency: true,
    animation: true,
    universal: false,
    sizeRank: 2,
    text: {
      en: {
        summary:
          "WebP is a modern image format by Google that supports lossy and lossless compression plus transparency. WebP images are typically 25–35% smaller than JPG or PNG at similar quality and work in all current browsers.",
        bestFor: ["websites and web performance", "smaller files with transparency", "replacing JPG and PNG online"],
        drawbacks: ["some older desktop apps can't open it", "less common outside the web"],
      },
      es: {
        summary:
          "WebP es un formato de imagen moderno creado por Google que admite compresión con y sin pérdida, además de transparencia. Una imagen WebP suele pesar entre un 25 y un 35 % menos que un JPG o PNG de calidad similar y funciona en todos los navegadores actuales.",
        bestFor: ["sitios web y rendimiento", "archivos livianos con transparencia", "reemplazar JPG y PNG en la web"],
        drawbacks: ["algunas apps de escritorio antiguas no lo abren", "menos común fuera de la web"],
      },
    },
  },
  avif: {
    fullName: "AV1 Image File Format",
    year: 2019,
    creator: "Alliance for Open Media",
    compression: "both",
    transparency: true,
    animation: true,
    universal: false,
    sizeRank: 1,
    text: {
      en: {
        summary:
          "AVIF (AV1 Image File Format) is a next-generation image format based on the AV1 video codec. It usually produces the smallest files of any common format at the same visual quality, with support for transparency and HDR.",
        bestFor: ["the smallest possible web images", "high-quality photos at low size", "HDR and wide color"],
        drawbacks: ["slower to encode", "limited support in older software"],
      },
      es: {
        summary:
          "AVIF (AV1 Image File Format) es un formato de imagen de nueva generación basado en el códec de video AV1. Suele lograr los archivos más livianos entre los formatos comunes a igual calidad visual, con soporte para transparencia y HDR.",
        bestFor: ["imágenes web lo más livianas posible", "fotos de alta calidad con poco peso", "HDR y color amplio"],
        drawbacks: ["codifica más lento", "soporte limitado en software antiguo"],
      },
    },
  },
  gif: {
    fullName: "Graphics Interchange Format",
    year: 1987,
    creator: "CompuServe",
    compression: "lossless",
    transparency: true,
    animation: true,
    universal: true,
    sizeRank: 5,
    text: {
      en: {
        summary:
          "GIF (Graphics Interchange Format) is a 1987 image format best known for short looping animations. It is limited to 256 colors per frame, so photos look banded and animated GIFs are often much larger than the equivalent video.",
        bestFor: ["short looping animations", "simple graphics", "memes and reactions"],
        drawbacks: ["only 256 colors", "very large files for animation", "1-bit transparency only"],
      },
      es: {
        summary:
          "GIF (Graphics Interchange Format) es un formato de imagen de 1987 conocido por sus animaciones cortas en bucle. Está limitado a 256 colores por cuadro, por lo que las fotos se ven con bandas y un GIF animado suele pesar mucho más que el video equivalente.",
        bestFor: ["animaciones cortas en bucle", "gráficos simples", "memes y reacciones"],
        drawbacks: ["solo 256 colores", "archivos muy pesados para animación", "transparencia de 1 bit"],
      },
    },
  },
  bmp: {
    fullName: "Bitmap Image File",
    year: 1990,
    creator: "Microsoft",
    compression: "none",
    transparency: false,
    animation: false,
    universal: true,
    sizeRank: 5,
    text: {
      en: {
        summary:
          "BMP (Bitmap) is an uncompressed raster format from Microsoft Windows. It stores raw pixels, so files are very large, but it is simple and supported by almost every program.",
        bestFor: ["legacy Windows software", "raw pixel data", "simple tooling"],
        drawbacks: ["huge files", "no compression", "not suited to the web"],
      },
      es: {
        summary:
          "BMP (Bitmap) es un formato de imagen sin compresión de Microsoft Windows. Guarda los píxeles en bruto, así que los archivos son muy grandes, pero es simple y casi cualquier programa lo abre.",
        bestFor: ["software antiguo de Windows", "datos de píxeles en bruto", "herramientas simples"],
        drawbacks: ["archivos enormes", "sin compresión", "no apto para la web"],
      },
    },
  },
  tiff: {
    fullName: "Tagged Image File Format",
    year: 1986,
    creator: "Aldus (now Adobe)",
    compression: "lossless",
    transparency: true,
    animation: false,
    universal: false,
    sizeRank: 5,
    text: {
      en: {
        summary:
          "TIFF (Tagged Image File Format) is a high-quality lossless format used in printing, scanning, photography and archiving. It preserves full detail but produces large files that browsers can't display.",
        bestFor: ["printing and publishing", "scans and archives", "professional photo workflows"],
        drawbacks: ["large files", "not displayed by web browsers"],
      },
      es: {
        summary:
          "TIFF (Tagged Image File Format) es un formato sin pérdida de alta calidad usado en imprenta, escaneo, fotografía y archivo. Conserva todo el detalle pero genera archivos grandes que los navegadores no muestran.",
        bestFor: ["imprenta y publicaciones", "escaneos y archivo", "flujos de fotografía profesional"],
        drawbacks: ["archivos grandes", "los navegadores no lo muestran"],
      },
    },
  },
  ico: {
    fullName: "Windows Icon",
    year: 1985,
    creator: "Microsoft",
    compression: "lossless",
    transparency: true,
    animation: false,
    universal: false,
    sizeRank: 4,
    text: {
      en: {
        summary:
          "ICO is the Windows icon format, also used for website favicons (favicon.ico). An ICO image is at most 256×256 pixels and supports transparency.",
        bestFor: ["website favicons", "Windows app and shortcut icons"],
        drawbacks: ["maximum 256×256 pixels", "only useful for icons"],
      },
      es: {
        summary:
          "ICO es el formato de íconos de Windows, también usado para los favicons de los sitios web (favicon.ico). Una imagen ICO mide como máximo 256×256 píxeles y admite transparencia.",
        bestFor: ["favicons de sitios web", "íconos de apps y accesos directos de Windows"],
        drawbacks: ["máximo 256×256 píxeles", "solo sirve para íconos"],
      },
    },
  },
  svg: {
    fullName: "Scalable Vector Graphics",
    year: 2001,
    creator: "W3C",
    compression: "lossless",
    transparency: true,
    animation: true,
    universal: false,
    sizeRank: 1,
    vector: true,
    text: {
      en: {
        summary:
          "SVG (Scalable Vector Graphics) is an XML-based vector format: shapes are described mathematically, so an SVG stays sharp at any size. Many apps, social networks and documents only accept raster images, which is why SVGs are often converted.",
        bestFor: ["logos and icons", "illustrations", "graphics that must scale"],
        drawbacks: ["not accepted by many apps and social networks", "not suited to photos"],
      },
      es: {
        summary:
          "SVG (Scalable Vector Graphics) es un formato vectorial basado en XML: las formas se describen matemáticamente, así que un SVG se ve nítido en cualquier tamaño. Muchas apps, redes sociales y documentos solo aceptan imágenes rasterizadas, por eso se suelen convertir.",
        bestFor: ["logos e íconos", "ilustraciones", "gráficos que deben escalar"],
        drawbacks: ["muchas apps y redes sociales no lo aceptan", "no sirve para fotos"],
      },
    },
  },
  heic: {
    fullName: "High Efficiency Image Container (HEIF)",
    year: 2015,
    creator: "MPEG",
    compression: "lossy",
    transparency: true,
    animation: false,
    universal: false,
    sizeRank: 1,
    text: {
      en: {
        summary:
          "HEIC is the photo format iPhones and iPads use by default since iOS 11. It stores photos at roughly half the size of JPG, but Windows, Android, many websites and most web browsers can't open it without conversion.",
        bestFor: ["storing iPhone photos efficiently", "high quality at small size"],
        drawbacks: ["poor support outside Apple devices", "not displayed by most browsers"],
      },
      es: {
        summary:
          "HEIC es el formato de foto que usan por defecto el iPhone y el iPad desde iOS 11. Guarda las fotos con aproximadamente la mitad del peso de un JPG, pero Windows, Android, muchos sitios web y la mayoría de los navegadores no lo abren sin convertirlo.",
        bestFor: ["guardar fotos de iPhone ocupando poco", "alta calidad con poco peso"],
        drawbacks: ["poco soporte fuera de Apple", "la mayoría de los navegadores no lo muestran"],
      },
    },
  },

  // ------------------------------------------------------------------ videos
  mp4: {
    fullName: "MPEG-4 Part 14",
    year: 2001,
    creator: "MPEG",
    compression: "lossy",
    universal: true,
    sizeRank: 2,
    hasVideo: true,
    text: {
      en: {
        summary:
          "MP4 (MPEG-4 Part 14) is the most compatible video format. With H.264 video and AAC audio — what Wasmify produces — it plays on every phone, computer, TV, browser and social network.",
        bestFor: ["sharing and uploading video", "playback on any device", "social media"],
        drawbacks: ["lossy compression", "H.264 is less efficient than newer codecs"],
      },
      es: {
        summary:
          "MP4 (MPEG-4 Parte 14) es el formato de video más compatible. Con video H.264 y audio AAC —lo que genera Wasmify— se reproduce en cualquier teléfono, computadora, TV, navegador y red social.",
        bestFor: ["compartir y subir videos", "reproducir en cualquier dispositivo", "redes sociales"],
        drawbacks: ["compresión con pérdida", "H.264 es menos eficiente que códecs más nuevos"],
      },
    },
  },
  webm: {
    fullName: "WebM",
    year: 2010,
    creator: "Google",
    compression: "lossy",
    universal: false,
    sizeRank: 2,
    hasVideo: true,
    text: {
      en: {
        summary:
          "WebM is an open, royalty-free video format designed for the web. Wasmify encodes WebM with VP8 video and Opus audio, which play natively in Chrome, Firefox, Edge and other modern browsers.",
        bestFor: ["videos embedded in websites", "open, royalty-free distribution", "HTML5 video"],
        drawbacks: ["limited support in some Apple apps and older devices"],
      },
      es: {
        summary:
          "WebM es un formato de video abierto y libre de regalías pensado para la web. Wasmify codifica WebM con video VP8 y audio Opus, que se reproducen de forma nativa en Chrome, Firefox, Edge y otros navegadores modernos.",
        bestFor: ["videos incrustados en sitios web", "distribución abierta y sin regalías", "video HTML5"],
        drawbacks: ["soporte limitado en algunas apps de Apple y dispositivos antiguos"],
      },
    },
  },
  mov: {
    fullName: "QuickTime File Format",
    year: 1991,
    creator: "Apple",
    compression: "lossy",
    universal: false,
    sizeRank: 3,
    hasVideo: true,
    text: {
      en: {
        summary:
          "MOV is Apple's QuickTime video container, used by iPhone cameras and macOS apps such as Final Cut Pro and iMovie. It's well supported on Apple devices but less so on Windows, Android and the web.",
        bestFor: ["iPhone and Mac workflows", "editing in Apple apps"],
        drawbacks: ["less compatible outside Apple", "often larger files"],
      },
      es: {
        summary:
          "MOV es el contenedor de video QuickTime de Apple, usado por la cámara del iPhone y por apps de macOS como Final Cut Pro e iMovie. Funciona muy bien en dispositivos Apple, pero no tanto en Windows, Android y la web.",
        bestFor: ["flujos de trabajo con iPhone y Mac", "edición en apps de Apple"],
        drawbacks: ["menos compatible fuera de Apple", "archivos a menudo más pesados"],
      },
    },
  },
  avi: {
    fullName: "Audio Video Interleave",
    year: 1992,
    creator: "Microsoft",
    compression: "lossy",
    universal: false,
    sizeRank: 4,
    hasVideo: true,
    text: {
      en: {
        summary:
          "AVI (Audio Video Interleave) is a video container introduced by Microsoft in 1992. It's common in older video archives and cameras, but browsers can't play it and files are often large.",
        bestFor: ["legacy Windows software", "old video archives"],
        drawbacks: ["not playable in browsers", "large files", "outdated codecs"],
      },
      es: {
        summary:
          "AVI (Audio Video Interleave) es un contenedor de video que Microsoft lanzó en 1992. Es común en archivos de video y cámaras antiguas, pero los navegadores no lo reproducen y los archivos suelen ser pesados.",
        bestFor: ["software antiguo de Windows", "archivos de video viejos"],
        drawbacks: ["no se reproduce en navegadores", "archivos pesados", "códecs desactualizados"],
      },
    },
  },
  mkv: {
    fullName: "Matroska Video",
    year: 2002,
    creator: "Matroska.org",
    compression: "lossy",
    universal: false,
    sizeRank: 3,
    hasVideo: true,
    text: {
      en: {
        summary:
          "MKV (Matroska) is an open container that can hold many video, audio and subtitle tracks in one file. It's popular for movies and recordings, but phones, browsers and editing apps often can't play it.",
        bestFor: ["movies with multiple audio or subtitle tracks", "screen and game recordings"],
        drawbacks: ["limited support on phones, browsers and editors"],
      },
      es: {
        summary:
          "MKV (Matroska) es un contenedor abierto que puede guardar varias pistas de video, audio y subtítulos en un solo archivo. Es popular para películas y grabaciones, pero teléfonos, navegadores y editores muchas veces no lo reproducen.",
        bestFor: ["películas con varias pistas de audio o subtítulos", "grabaciones de pantalla y juegos"],
        drawbacks: ["soporte limitado en teléfonos, navegadores y editores"],
      },
    },
  },

  // ------------------------------------------------------------------- audio
  mp3: {
    fullName: "MPEG-1 Audio Layer III",
    year: 1993,
    creator: "Fraunhofer IIS / MPEG",
    compression: "lossy",
    universal: true,
    sizeRank: 2,
    audioOnly: true,
    text: {
      en: {
        summary:
          "MP3 (MPEG-1 Audio Layer III) is the most universally supported audio format. Its lossy compression keeps music and speech small, and it plays on every phone, computer, car stereo and browser.",
        bestFor: ["music and podcasts", "playback on any device", "extracting audio from video"],
        drawbacks: ["lossy compression", "less efficient than AAC or Opus"],
      },
      es: {
        summary:
          "MP3 (MPEG-1 Audio Layer III) es el formato de audio con mayor compatibilidad. Su compresión con pérdida hace que música y voz ocupen poco, y se reproduce en cualquier teléfono, computadora, estéreo de auto y navegador.",
        bestFor: ["música y podcasts", "reproducir en cualquier dispositivo", "extraer el audio de un video"],
        drawbacks: ["compresión con pérdida", "menos eficiente que AAC u Opus"],
      },
    },
  },
  wav: {
    fullName: "Waveform Audio File Format",
    year: 1991,
    creator: "Microsoft & IBM",
    compression: "none",
    universal: true,
    sizeRank: 5,
    audioOnly: true,
    text: {
      en: {
        summary:
          "WAV (Waveform Audio File Format) stores uncompressed PCM audio. It offers perfect quality and is the standard for recording and editing, but files are roughly 10 MB per minute of CD-quality stereo.",
        bestFor: ["recording and audio editing", "maximum quality", "sound effects"],
        drawbacks: ["very large files", "limited metadata"],
      },
      es: {
        summary:
          "WAV (Waveform Audio File Format) guarda audio PCM sin compresión. Ofrece calidad perfecta y es el estándar para grabar y editar, pero ocupa unos 10 MB por minuto en estéreo con calidad de CD.",
        bestFor: ["grabación y edición de audio", "máxima calidad", "efectos de sonido"],
        drawbacks: ["archivos muy pesados", "metadatos limitados"],
      },
    },
  },
  ogg: {
    fullName: "Ogg Vorbis",
    year: 2000,
    creator: "Xiph.Org Foundation",
    compression: "lossy",
    universal: false,
    sizeRank: 2,
    audioOnly: true,
    text: {
      en: {
        summary:
          "OGG is an open, royalty-free container from the Xiph.Org Foundation, usually holding Vorbis or Opus audio. It's common in games and open-source software and plays in most browsers except some Apple ones.",
        bestFor: ["games", "open-source projects", "web audio"],
        drawbacks: ["limited support on some Apple devices"],
      },
      es: {
        summary:
          "OGG es un contenedor abierto y libre de regalías de la Fundación Xiph.Org, que suele contener audio Vorbis u Opus. Es común en videojuegos y software libre, y se reproduce en la mayoría de los navegadores salvo algunos de Apple.",
        bestFor: ["videojuegos", "proyectos de software libre", "audio web"],
        drawbacks: ["soporte limitado en algunos dispositivos Apple"],
      },
    },
  },
  flac: {
    fullName: "Free Lossless Audio Codec",
    year: 2001,
    creator: "Xiph.Org Foundation",
    compression: "lossless",
    universal: false,
    sizeRank: 4,
    audioOnly: true,
    text: {
      en: {
        summary:
          "FLAC (Free Lossless Audio Codec) compresses audio without losing any quality, typically to 50–60% of the WAV size. It's the standard for lossless music libraries and hi-res downloads.",
        bestFor: ["lossless music libraries", "archiving CDs", "hi-res audio"],
        drawbacks: ["larger than MP3 or AAC", "not supported by some players"],
      },
      es: {
        summary:
          "FLAC (Free Lossless Audio Codec) comprime el audio sin perder calidad, normalmente al 50–60 % del tamaño de un WAV. Es el estándar para bibliotecas de música sin pérdida y descargas en alta resolución.",
        bestFor: ["bibliotecas de música sin pérdida", "archivar CDs", "audio en alta resolución"],
        drawbacks: ["más pesado que MP3 o AAC", "algunos reproductores no lo soportan"],
      },
    },
  },
  aac: {
    fullName: "Advanced Audio Coding",
    year: 1997,
    creator: "MPEG",
    compression: "lossy",
    universal: true,
    sizeRank: 2,
    audioOnly: true,
    text: {
      en: {
        summary:
          "AAC (Advanced Audio Coding) is a lossy audio codec designed as the successor to MP3. It sounds better than MP3 at the same bitrate and is the default audio for Apple Music, YouTube and MP4 video.",
        bestFor: ["streaming and Apple devices", "better quality than MP3 at the same size"],
        drawbacks: ["lossy compression", "raw .aac files are less common than .m4a"],
      },
      es: {
        summary:
          "AAC (Advanced Audio Coding) es un códec de audio con pérdida pensado como sucesor del MP3. Suena mejor que un MP3 con el mismo bitrate y es el audio por defecto de Apple Music, YouTube y los videos MP4.",
        bestFor: ["streaming y dispositivos Apple", "mejor calidad que MP3 al mismo tamaño"],
        drawbacks: ["compresión con pérdida", "los .aac sueltos son menos comunes que los .m4a"],
      },
    },
  },
  m4a: {
    fullName: "MPEG-4 Audio",
    year: 2001,
    creator: "MPEG / Apple",
    compression: "lossy",
    universal: true,
    sizeRank: 2,
    audioOnly: true,
    text: {
      en: {
        summary:
          "M4A is an MPEG-4 audio file, usually containing AAC audio. It's the format of iTunes purchases and iPhone voice memos, and plays on almost every modern device.",
        bestFor: ["iPhone voice memos", "iTunes and Apple Music", "good quality at small size"],
        drawbacks: ["some older players expect MP3"],
      },
      es: {
        summary:
          "M4A es un archivo de audio MPEG-4 que normalmente contiene audio AAC. Es el formato de las compras de iTunes y de las notas de voz del iPhone, y se reproduce en casi cualquier dispositivo moderno.",
        bestFor: ["notas de voz del iPhone", "iTunes y Apple Music", "buena calidad con poco peso"],
        drawbacks: ["algunos reproductores antiguos esperan MP3"],
      },
    },
  },
  opus: {
    fullName: "Opus Interactive Audio Codec",
    year: 2012,
    creator: "IETF",
    compression: "lossy",
    universal: false,
    sizeRank: 1,
    audioOnly: true,
    text: {
      en: {
        summary:
          "Opus is an open, royalty-free audio codec standardized by the IETF in 2012. It delivers the best quality per bit of any common codec and is used by WhatsApp voice notes, Discord and WebRTC calls.",
        bestFor: ["voice notes and calls", "the smallest audio files", "web streaming"],
        drawbacks: ["less supported by older players and car stereos"],
      },
      es: {
        summary:
          "Opus es un códec de audio abierto y libre de regalías estandarizado por la IETF en 2012. Ofrece la mejor calidad por bit entre los códecs comunes y lo usan las notas de voz de WhatsApp, Discord y las llamadas WebRTC.",
        bestFor: ["notas de voz y llamadas", "archivos de audio lo más livianos posible", "streaming web"],
        drawbacks: ["menos soporte en reproductores y estéreos antiguos"],
      },
    },
  },
  wma: {
    fullName: "Windows Media Audio",
    year: 1999,
    creator: "Microsoft",
    compression: "lossy",
    universal: false,
    sizeRank: 2,
    audioOnly: true,
    text: {
      en: {
        summary:
          "WMA (Windows Media Audio) is Microsoft's audio format from 1999, common in older Windows Media Player libraries. Phones, Macs, browsers and most modern apps can't play it, so WMA files are usually converted to MP3 or M4A.",
        bestFor: ["legacy Windows Media Player libraries"],
        drawbacks: ["not playable in browsers, on Macs or most phones", "largely abandoned format"],
      },
      es: {
        summary:
          "WMA (Windows Media Audio) es el formato de audio de Microsoft de 1999, común en bibliotecas antiguas de Windows Media Player. Los teléfonos, las Mac, los navegadores y la mayoría de las apps modernas no lo reproducen, por eso se suele convertir a MP3 o M4A.",
        bestFor: ["bibliotecas antiguas de Windows Media Player"],
        drawbacks: ["no se reproduce en navegadores, Mac ni la mayoría de los teléfonos", "formato prácticamente abandonado"],
      },
    },
  },
  aiff: {
    fullName: "Audio Interchange File Format",
    year: 1988,
    creator: "Apple",
    compression: "none",
    universal: false,
    sizeRank: 5,
    audioOnly: true,
    text: {
      en: {
        summary:
          "AIFF (Audio Interchange File Format) is Apple's uncompressed PCM audio format, the Mac counterpart of WAV. It's used in music production and by apps like Logic Pro and GarageBand, with files of about 10 MB per minute of CD-quality stereo.",
        bestFor: ["music production on Mac", "lossless masters", "Logic Pro and GarageBand"],
        drawbacks: ["very large files", "less supported outside Apple software"],
      },
      es: {
        summary:
          "AIFF (Audio Interchange File Format) es el formato de audio PCM sin compresión de Apple, el equivalente en Mac del WAV. Se usa en producción musical y en apps como Logic Pro y GarageBand, y ocupa unos 10 MB por minuto en estéreo con calidad de CD.",
        bestFor: ["producción musical en Mac", "másters sin pérdida", "Logic Pro y GarageBand"],
        drawbacks: ["archivos muy pesados", "menos soporte fuera del software de Apple"],
      },
    },
  },
  weba: {
    fullName: "WebM Audio",
    year: 2010,
    creator: "Google",
    compression: "lossy",
    universal: false,
    sizeRank: 1,
    audioOnly: true,
    text: {
      en: {
        summary:
          "WebM audio (.weba) is an audio-only WebM file, usually with Opus or Vorbis audio. Browsers produce it when recording from the microphone (for example with the MediaRecorder API), but many players and phones can't open it.",
        bestFor: ["audio recorded in the browser", "small web audio files"],
        drawbacks: ["many players and editors can't open it"],
      },
      es: {
        summary:
          "WebM audio (.weba) es un archivo WebM solo de audio, normalmente con audio Opus o Vorbis. Los navegadores lo generan al grabar desde el micrófono (por ejemplo, con la API MediaRecorder), pero muchos reproductores y teléfonos no lo abren.",
        bestFor: ["audio grabado en el navegador", "archivos de audio web livianos"],
        drawbacks: ["muchos reproductores y editores no lo abren"],
      },
    },
  },
};

export function getFormatFacts(id: string): FormatFacts | undefined {
  return FORMAT_FACTS[id];
}
