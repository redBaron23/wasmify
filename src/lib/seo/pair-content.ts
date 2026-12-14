/**
 * Builds the copy of a conversion landing page (/en/png-to-jpg) from the
 * facts of its two formats, so every page says something specific to its
 * pair: what each format is, when the conversion makes sense, what changes
 * (transparency, animation, quality, size) and pair-specific FAQs.
 */
import { getFormatFacts, type FormatFacts } from "@/content/format-facts";
import { kindNames } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/config";
import type { ConversionPair } from "./pairs";

export interface PairContent {
  title: string;
  metaDescription: string;
  h1: string;
  /** Direct answer shown right under the H1 (first thing AI/snippets quote). */
  intro: string;
  steps: string[];
  about: { label: string; summary: string; bestFor: string[]; drawbacks: string[] }[];
  when: string[];
  notes: string[];
  comparison: { property: string; from: string; to: string }[];
  faq: { q: string; a: string }[];
}

type T = (en: string, es: string) => string;

function genericFacts(pair: ConversionPair, side: "from" | "to"): FormatFacts {
  const label = side === "from" ? pair.from.label : pair.to.label;
  return {
    fullName: label,
    compression: "lossy",
    text: {
      en: { summary: `${label} is a common ${kindNames("en", pair.kind).singular} format.`, bestFor: [], drawbacks: [] },
      es: { summary: `${label} es un formato de ${kindNames("es", pair.kind).singular} muy usado.`, bestFor: [], drawbacks: [] },
    },
  };
}

function list(locale: Locale, items: string[]): string {
  if (items.length <= 1) return items.join("");
  const and = locale === "es" ? " y " : " and ";
  return `${items.slice(0, -1).join(", ")}${and}${items[items.length - 1]}`;
}

export function buildPairContent(pair: ConversionPair, locale: Locale): PairContent {
  const t: T = (en, es) => (locale === "es" ? es : en);
  const A = pair.from.label;
  const B = pair.to.label;
  const fa = getFormatFacts(pair.from.id) ?? genericFacts(pair, "from");
  const fb = getFormatFacts(pair.to.id) ?? genericFacts(pair, "to");
  const ta = fa.text[locale];
  const tb = fb.text[locale];
  // Every non-image output is produced by ffmpeg.wasm (video and audio).
  const isFfmpeg = pair.to.engine !== "image";
  const toAudio = !!fb.audioOnly;
  const isAudioOutput = pair.to.engine === "audio" || toAudio;
  const fromVideo = !!fa.hasVideo;
  const toVideo = !!fb.hasVideo;
  const gifToVideo = pair.from.id === "gif" && toVideo;
  const videoToGif = fromVideo && pair.to.id === "gif";
  const extractAudio = fromVideo && toAudio;
  const fileWord = t("files", "archivos");

  // ------------------------------------------------------------- headings
  const h1 = t(`Convert ${A} to ${B} online — free and private`, `Convertir ${A} a ${B} online — gratis y privado`);
  const title = t(
    `${A} to ${B} Converter — Free, No Upload | Wasmify`,
    `Convertir ${A} a ${B} gratis y sin subir archivos | Wasmify`
  );

  const benefit = extractAudio
    ? t(`extract the audio track as ${B}`, `extraer la pista de audio como ${B}`)
    : fb.universal && !fa.universal
    ? t(`get ${B} files that open everywhere`, `obtener un ${B} que se abre en cualquier lado`)
    : (fb.sizeRank ?? 3) < (fa.sizeRank ?? 3)
    ? t(`get smaller ${B} files`, `obtener archivos ${B} más livianos`)
    : t(`get ${B} files`, `obtener un archivo ${B}`);

  const intro = t(
    `To convert ${A} to ${B}, drop your ${A} ${fileWord} into the converter on this page, keep ${B} selected and click Convert. Wasmify converts them inside your browser with WebAssembly — nothing is uploaded, there's no sign-up and no watermark — so you can ${benefit} in seconds, privately.`,
    `Para convertir ${A} a ${B}, soltá tus ${fileWord} ${A} en el conversor de esta página, dejá ${B} seleccionado y hacé clic en Convertir. Wasmify los convierte dentro de tu navegador con WebAssembly —no se sube nada, no hace falta registrarse y no agrega marcas de agua—, así podés ${benefit} en segundos y de forma privada.`
  );

  const metaDescription = t(
    `Convert ${A} to ${B} free in your browser. No upload, no sign-up: files are converted on your device with WebAssembly. Batch conversion and .zip download.`,
    `Convertí ${A} a ${B} gratis en tu navegador. Sin subir archivos ni registrarte: se convierten en tu dispositivo con WebAssembly. Conversión por lotes y descarga en .zip.`
  );

  // ----------------------------------------------------------------- steps
  const steps = [
    t(
      `Drop your ${A} ${fileWord} on the converter, click it to browse, or paste with Ctrl+V. You can add many at once.`,
      `Soltá tus ${fileWord} ${A} en el conversor, hacé clic para buscarlos o pegalos con Ctrl+V. Podés agregar muchos a la vez.`
    ),
    pair.to.supportsBitrate
      ? t(
          `Check that ${B} is selected as the output format and pick a bitrate (higher sounds better, lower makes smaller files).`,
          `Verificá que ${B} esté elegido como formato de salida y elegí el bitrate (más alto suena mejor, más bajo ocupa menos).`
        )
      : pair.to.supportsQuality
      ? t(
          `Check that ${B} is selected as the output format and adjust the quality slider if you want smaller files.`,
          `Verificá que ${B} esté elegido como formato de salida y ajustá la calidad si querés archivos más livianos.`
        )
      : t(`Check that ${B} is selected as the output format.`, `Verificá que ${B} esté elegido como formato de salida.`),
    t(
      `Click Convert. Each file is converted locally${isFfmpeg ? " with ffmpeg.wasm" : " with WebAssembly"}; progress is shown per file.`,
      `Hacé clic en Convertir. Cada archivo se convierte localmente${isFfmpeg ? " con ffmpeg.wasm" : " con WebAssembly"} y ves el progreso de cada uno.`
    ),
    t(
      `Download each ${B} file, or all of them together as a .zip.`,
      `Descargá cada archivo ${B} o todos juntos en un .zip.`
    ),
  ];

  // ----------------------------------------------------------------- about
  const about = [
    { label: A, summary: ta.summary, bestFor: ta.bestFor, drawbacks: ta.drawbacks },
    { label: B, summary: tb.summary, bestFor: tb.bestFor, drawbacks: tb.drawbacks },
  ];

  // ------------------------------------------------------------------ when
  const when: string[] = [];
  if (pair.from.id === "heic")
    when.push(t(
      `To share iPhone photos with Windows PCs, Android phones, websites or people who can't open HEIC.`,
      `Para compartir fotos del iPhone con PCs con Windows, teléfonos Android, sitios web o personas que no pueden abrir HEIC.`
    ));
  if (fb.universal && !fa.universal)
    when.push(t(
      `For compatibility: ${B} opens on practically every device and app, while ${A} doesn't.`,
      `Por compatibilidad: ${B} se abre en prácticamente cualquier dispositivo y app, y ${A} no.`
    ));
  if (extractAudio)
    when.push(t(
      `To keep only the sound of a video — music, a talk or a podcast — as a ${B} you can play anywhere.`,
      `Para quedarte solo con el sonido de un video —música, una charla o un podcast— en un ${B} que se reproduce en cualquier lado.`
    ));
  if (gifToVideo)
    when.push(t(
      `To shrink an animated GIF: the same animation as ${B} is usually many times smaller and plays smoothly on social networks and chat apps.`,
      `Para achicar un GIF animado: la misma animación en ${B} suele pesar muchas veces menos y se reproduce fluida en redes sociales y apps de chat.`
    ));
  if (videoToGif)
    when.push(t(
      `To turn a short clip into a looping animation you can paste anywhere GIFs are accepted.`,
      `Para convertir un clip corto en una animación en bucle que podés pegar en cualquier lugar donde se acepten GIFs.`
    ));
  if (!extractAudio && !gifToVideo && (fb.sizeRank ?? 3) < (fa.sizeRank ?? 3))
    when.push(t(
      `To save space: ${B} files are usually smaller than ${A} for the same content.`,
      `Para ahorrar espacio: los archivos ${B} suelen pesar menos que los ${A} con el mismo contenido.`
    ));
  if (["webp", "avif"].includes(pair.to.id))
    when.push(t(
      `To speed up a website: lighter ${B} images load faster and improve Core Web Vitals such as LCP.`,
      `Para acelerar un sitio web: las imágenes ${B} más livianas cargan más rápido y mejoran las Core Web Vitals como el LCP.`
    ));
  if (fb.compression === "lossless" && (fa.compression === "lossy" || fa.compression === "both") && !extractAudio)
    when.push(t(
      `To edit and re-save without adding more compression artifacts (it won't restore detail already lost in ${A}).`,
      `Para editar y volver a guardar sin sumar más artefactos de compresión (no recupera el detalle que ya se perdió en ${A}).`
    ));
  if (fa.vector)
    when.push(t(
      `To use a vector logo or illustration where only raster images are accepted, such as social networks, documents or messaging apps.`,
      `Para usar un logo o ilustración vectorial donde solo se aceptan imágenes rasterizadas, como redes sociales, documentos o apps de mensajería.`
    ));
  if (pair.to.id === "ico")
    when.push(t(`To create a favicon.ico for a website or an icon for a Windows shortcut.`, `Para crear el favicon.ico de un sitio web o un ícono para un acceso directo de Windows.`));
  if (pair.to.id === "tiff")
    when.push(t(`To send images to a print shop or archive them in a lossless format.`, `Para mandar imágenes a una imprenta o archivarlas en un formato sin pérdida.`));
  if (pair.to.id === "mov")
    when.push(t(`To edit the video in iMovie, Final Cut Pro or other Apple apps.`, `Para editar el video en iMovie, Final Cut Pro u otras apps de Apple.`));
  if (pair.to.id === "webm" && fromVideo)
    when.push(t(`To embed the video on a website with an open, royalty-free format.`, `Para incrustar el video en un sitio web con un formato abierto y libre de regalías.`));
  if (pair.to.id === "png" && !fa.transparency)
    when.push(t(`To add transparency later in an editor, which ${A} can't store.`, `Para agregar transparencia después en un editor, algo que ${A} no puede guardar.`));
  if (when.length < 2 && tb.bestFor.length)
    when.push(t(`${B} is a good fit for ${list(locale, tb.bestFor)}.`, `${B} es ideal para ${list(locale, tb.bestFor)}.`));
  if (when.length < 2 && ta.drawbacks.length)
    when.push(t(
      `To avoid ${A}'s limitations: ${list(locale, ta.drawbacks)}.`,
      `Para evitar las limitaciones de ${A}: ${list(locale, ta.drawbacks)}.`
    ));

  // ----------------------------------------------------------------- notes
  const notes: string[] = [];
  if (fa.transparency && pair.to.id === "jpg")
    notes.push(t(
      `JPG has no transparency, so transparent areas of your ${A} are filled with white.`,
      `JPG no tiene transparencia, así que las zonas transparentes de tu ${A} se rellenan con blanco.`
    ));
  else if (fa.transparency && fb.transparency === false && !toAudio && !toVideo)
    notes.push(t(`${B} doesn't support transparency, so transparent areas won't be kept.`, `${B} no admite transparencia, así que las zonas transparentes no se conservan.`));
  if (fa.animation && !fb.animation && !fa.vector && !toVideo && pair.kind === "image")
    notes.push(t(
      `${B} is a still image format: an animated ${A} is converted from its first frame.`,
      `${B} es un formato de imagen fija: un ${A} animado se convierte a partir de su primer cuadro.`
    ));
  if (pair.to.id === "ico")
    notes.push(t(`ICO images are at most 256×256 pixels, so larger images are scaled down proportionally.`, `Las imágenes ICO miden como máximo 256×256 píxeles, así que las más grandes se reducen manteniendo la proporción.`));
  if (pair.to.id === "gif" && !videoToGif)
    notes.push(t(`GIF is limited to 256 colors, so photos may show banding.`, `GIF está limitado a 256 colores, así que las fotos pueden mostrar bandas.`));
  if (videoToGif)
    notes.push(t(
      `GIFs are limited to 256 colors and have no sound, and they grow quickly with length and resolution. Keep clips short and use the resolution and frame-rate options for smaller files.`,
      `Los GIF están limitados a 256 colores, no tienen sonido y crecen rápido con la duración y la resolución. Usá clips cortos y las opciones de resolución y cuadros por segundo para lograr archivos más livianos.`
    ));
  if (fa.vector)
    notes.push(t(
      `The SVG is rasterized at its own declared size (1024 px if it declares none); the result no longer scales without losing sharpness.`,
      `El SVG se rasteriza a su tamaño declarado (1024 px si no declara ninguno); el resultado ya no escala sin perder nitidez.`
    ));
  if (extractAudio)
    notes.push(t(
      `The video must contain an audio track; the picture is discarded.`,
      `El video tiene que tener una pista de audio; la imagen se descarta.`
    ));
  if (toVideo && fromVideo)
    notes.push(t(
      `You can change the resolution, frame rate and quality, or remove the sound, under “Advanced video options”.`,
      `Podés cambiar la resolución, los cuadros por segundo y la calidad, o quitar el sonido, en “Opciones avanzadas de video”.`
    ));
  if (isAudioOutput)
    notes.push(t(
      `Under “Audio options” you can change the sample rate and channels (stereo or mono), trim the audio and normalize the volume.`,
      `En “Opciones de audio” podés cambiar la frecuencia de muestreo y los canales (estéreo o mono), recortar el audio y normalizar el volumen.`
    ));
  if (isFfmpeg)
    notes.push(t(
      `The first video or audio conversion downloads the ffmpeg.wasm engine (about 30 MB) once; after that it's cached.`,
      `La primera conversión de video o audio descarga una sola vez el motor ffmpeg.wasm (unos 30 MB); después queda en caché.`
    ));
  if (fa.compression === "lossy" && fb.compression === "lossy" && !extractAudio)
    notes.push(
      isAudioOutput
        ? t(
            `Both formats are lossy, so each conversion loses a little quality. Choose a high bitrate (192 kbps or more) for music.`,
            `Ambos formatos son con pérdida, así que cada conversión pierde un poco de calidad. Para música elegí un bitrate alto (192 kbps o más).`
          )
        : t(
            `Both formats are lossy. Use a high quality setting (80–90%) to keep the result close to the original.`,
            `Ambos formatos son con pérdida. Usá una calidad alta (80–90 %) para que el resultado quede parecido al original.`
          )
    );

  // ------------------------------------------------------------ comparison
  const yes = t("Yes", "Sí");
  const no = t("No", "No");
  const compressionLabel = (c: FormatFacts["compression"]) =>
    ({
      lossy: t("Lossy", "Con pérdida"),
      lossless: t("Lossless", "Sin pérdida"),
      both: t("Lossy or lossless", "Con o sin pérdida"),
      none: t("Uncompressed", "Sin compresión"),
    })[c];
  const sizeLabel = (r?: number) =>
    r === undefined
      ? "—"
      : [t("Very small", "Muy chico"), t("Small", "Chico"), t("Medium", "Medio"), t("Large", "Grande"), t("Very large", "Muy grande")][r - 1];
  const bool = (v?: boolean) => (v === undefined ? "—" : v ? yes : no);

  const comparison: PairContent["comparison"] = [
    { property: t("Full name", "Nombre completo"), from: fa.fullName, to: fb.fullName },
    { property: t("Compression", "Compresión"), from: compressionLabel(fa.compression), to: compressionLabel(fb.compression) },
  ];
  if (pair.kind === "image" && !toVideo) {
    comparison.push(
      { property: t("Transparency", "Transparencia"), from: bool(fa.transparency), to: bool(fb.transparency) },
      { property: t("Animation", "Animación"), from: bool(fa.animation), to: bool(fb.animation) }
    );
  }
  comparison.push(
    { property: t("Typical file size", "Peso típico"), from: sizeLabel(fa.sizeRank), to: sizeLabel(fb.sizeRank) },
    {
      property: t("Compatibility", "Compatibilidad"),
      from: fa.universal ? t("Universal", "Universal") : t("Limited", "Limitada"),
      to: fb.universal ? t("Universal", "Universal") : t("Limited", "Limitada"),
    },
    { property: t("Introduced", "Año"), from: fa.year ? String(fa.year) : "—", to: fb.year ? String(fb.year) : "—" },
    { property: t("Created by", "Creado por"), from: fa.creator ?? "—", to: fb.creator ?? "—" }
  );

  // ------------------------------------------------------------------- faq
  const faq: PairContent["faq"] = [
    {
      q: t(`Is it safe to convert ${A} to ${B} with Wasmify?`, `¿Es seguro convertir ${A} a ${B} con Wasmify?`),
      a: t(
        `Yes. The conversion runs entirely in your browser with WebAssembly, so your ${A} ${fileWord} are never uploaded to a server. Wasmify is free, open source and needs no account.`,
        `Sí. La conversión se hace por completo en tu navegador con WebAssembly, así que tus ${fileWord} ${A} nunca se suben a un servidor. Wasmify es gratis, de código abierto y no necesita cuenta.`
      ),
    },
  ];

  let qualityAnswer: string;
  if (extractAudio)
    qualityAnswer =
      fb.compression === "lossless" || fb.compression === "none"
        ? t(
            `Only the audio is kept; the picture is discarded. ${B} is lossless, so the sound is stored exactly as decoded from the video.`,
            `Solo se conserva el audio; la imagen se descarta. ${B} es sin pérdida, así que el sonido se guarda tal cual se decodifica del video.`
          )
        : t(
            `Only the audio is kept; the picture is discarded. ${B} is lossy, so pick a high bitrate for music.`,
            `Solo se conserva el audio; la imagen se descarta. ${B} es con pérdida, así que elegí un bitrate alto para música.`
          );
  else if (fb.compression === "lossless" || fb.compression === "none")
    qualityAnswer = t(
      `No. ${B} is ${fb.compression === "none" ? "uncompressed" : "lossless"}, so the result keeps ${isAudioOutput ? "all the sound" : "every pixel"} of the ${A}${pair.to.id === "ico" ? " (scaled to at most 256×256)" : ""}. The file may be larger, though.`,
      `No. ${B} es ${fb.compression === "none" ? "sin compresión" : "sin pérdida"}, así que el resultado conserva ${isAudioOutput ? "todo el sonido" : "cada píxel"} del ${A}${pair.to.id === "ico" ? " (reducido a 256×256 como máximo)" : ""}. Eso sí, el archivo puede pesar más.`
    );
  else
    qualityAnswer = t(
      `${B} uses lossy compression, so some detail is discarded to make the file smaller. At the default setting the difference is hard to notice; raise the ${pair.to.supportsBitrate ? "bitrate" : "quality slider"} if you need it closer to the original.`,
      `${B} usa compresión con pérdida, así que descarta algo de detalle para que el archivo pese menos. Con la configuración por defecto la diferencia casi no se nota; subí ${pair.to.supportsBitrate ? "el bitrate" : "la calidad"} si lo necesitás más fiel al original.`
    );
  faq.push({ q: t(`Will I lose quality converting ${A} to ${B}?`, `¿Pierdo calidad al convertir ${A} a ${B}?`), a: qualityAnswer });

  faq.push({
    q: t(`Can I convert many ${A} files to ${B} at once?`, `¿Puedo convertir muchos ${A} a ${B} a la vez?`),
    a: t(
      `Yes. Add as many ${A} ${fileWord} as you want; they're converted one after another and you can download them all together as a .zip.`,
      `Sí. Agregá todos los ${fileWord} ${A} que quieras; se convierten uno tras otro y podés descargarlos todos juntos en un .zip.`
    ),
  });

  if (fa.transparency && pair.kind === "image" && !toVideo)
    faq.push({
      q: t(`Does ${B} keep the transparency of my ${A}?`, `¿${B} conserva la transparencia de mi ${A}?`),
      a: fb.transparency
        ? t(`Yes. ${B} supports transparency, so transparent areas are preserved.`, `Sí. ${B} admite transparencia, así que las zonas transparentes se conservan.`)
        : t(
            `No. ${B} has no transparency${pair.to.id === "jpg" ? ", so transparent areas become white" : ""}. Choose PNG, WebP or AVIF instead if you need it.`,
            `No. ${B} no tiene transparencia${pair.to.id === "jpg" ? ", así que las zonas transparentes quedan en blanco" : ""}. Si la necesitás, elegí PNG, WebP o AVIF.`
          ),
    });

  if (isFfmpeg)
    faq.push({
      q: t(`How long does converting ${A} to ${B} take?`, `¿Cuánto tarda convertir ${A} a ${B}?`),
      a: isAudioOutput && !fromVideo
        ? t(
            `Usually just a few seconds: audio is light to encode. A full album or a long recording can take a minute or two on slower devices.`,
            `Normalmente unos pocos segundos: el audio se codifica rápido. Un álbum completo o una grabación larga puede tardar uno o dos minutos en equipos lentos.`
          )
        : t(
            `It depends on the length and resolution of the video and on your device. A short clip usually takes seconds; long or 4K videos can take minutes.${toVideo ? " Lowering the resolution or frame rate makes it faster." : ""}`,
            `Depende de la duración y la resolución del video y de tu dispositivo. Un clip corto suele tardar segundos; los videos largos o en 4K pueden tardar minutos.${toVideo ? " Bajar la resolución o los cuadros por segundo lo acelera." : ""}`
          ),
    });

  faq.push({
    q: t(`Can I convert ${A} to ${B} on my phone?`, `¿Puedo convertir ${A} a ${B} desde el celular?`),
    a: t(
      `Yes. Wasmify works in modern mobile browsers on iPhone and Android, and in Chrome, Edge, Firefox and Safari on desktop. No app installation is required.`,
      `Sí. Wasmify funciona en los navegadores modernos de iPhone y Android, y en Chrome, Edge, Firefox y Safari de escritorio. No hace falta instalar ninguna app.`
    ),
  });

  return { title, metaDescription, h1, intro, steps, about, when, notes, comparison, faq };
}
