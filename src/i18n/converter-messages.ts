/**
 * Strings used by the converter UI (client components).
 *
 * Kept separate from the page dictionaries so only these few KB reach the
 * browser. Components read them with `useConverterMessages()`, which falls
 * back to English when no provider is mounted (tests, storybook…).
 *
 * New formats work without touching this file: `formatDescription` falls
 * back to the English description in src/config/formats.ts.
 */
import type { Locale } from "./config";
import type { ConversionErrorCode } from "@/lib/conversion-errors";

/** What the UI needs to explain a failed conversion (see use-conversion-queue). */
interface ErrorInfo {
  code: ConversionErrorCode;
  message?: string;
  retriedLight?: boolean;
}

/** Light-mode adjustments of a finished conversion (see video-converter). */
interface LightInfo {
  shortSide?: number;
  fps?: number;
  reason: "encoder-crash" | "out-of-memory" | "device";
}

const lightParts = (l: LightInfo) =>
  [l.shortSide ? `${l.shortSide}p` : null, l.fps ? `${l.fps} fps` : null]
    .filter(Boolean)
    .join(", ");

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

const en = {
  region: "File converter",
  chooseFiles: "Choose files to convert",
  startOver: "Start over",
  addMore: "Add more",
  filesToConvert: "Files to convert",
  outputSettings: "Output settings",
  fileCount: (n: number) => `${n} ${plural(n, "file", "files")}`,
  tipDrop: "Tip: drop more files anywhere on this card, or paste with",
  neverLeave: "Files never leave your device",
  downloadReady: (n: number) => `Download ${n} ready`,
  downloadFile: "Download file",
  downloadAll: (n: number) => `Download all (${n}) · .zip`,
  converting: (i: number, n: number) => `Converting ${i} of ${n}…`,
  convertingShort: "Converting…",
  convert: (n: number, retry: boolean) =>
    `${retry ? "Retry" : "Convert"} ${n} ${plural(n, "file", "files")}`,
  dropToAdd: "Drop to add files",
  dropHere: "Drop your files here",
  dropAny: "Drop images, videos or audio here",
  dropFormat: (label: string) => `Drop ${label} files here`,
  orBrowse: "or",
  browse: "browse your device",
  addMany: "— add as many as you like",
  statusConverting: (i: number, n: number) => `Converting file ${i} of ${n}`,
  statusReady: (n: number) => `${n} ${plural(n, "file", "files")} ready to download`,
  statusAdded: (n: number) => `${n} ${plural(n, "file", "files")} added`,
  rejectedOne: (name: string) => `“${name}” isn't a supported file`,
  rejectedMany: (n: number) => `${n} files aren't supported`,
  rejectedHint: (images: string, videos: string, audio: string) =>
    `Try ${images} images, ${videos} videos or ${audio} audio.`,
  partial: (done: number, failed: number) => `${done} converted, ${failed} failed`,
  partialHint: "Check the files marked in red and try again.",
  failed: (n: number) => (n === 1 ? "Conversion failed" : `${n} conversions failed`),
  failedHint: "See the message under each file for details.",
  ready: (n: number) => (n === 1 ? "Your file is ready" : `${n} files are ready`),
  readyHint: (n: number): string =>
    n === 1 ? "Click Download to save it." : "Download them one by one or all at once as a .zip.",
  zipError: "Couldn't create the download",
  zipErrorHint: "Try downloading the files one by one.",
  // Stepper
  steps: ["Add files", "Choose format", "Download"],
  progress: "Conversion progress",
  completed: " (completed)",
  // File item
  loadingPreview: "Loading preview",
  to: "to",
  convertingFile: (name: string) => `Converting ${name}`,
  stale: "Settings changed — convert again to apply",
  queued: "Ready",
  download: "Download",
  downloadName: (name: string) => `Download ${name}`,
  remove: "Remove",
  removeName: (name: string) => `Remove ${name}`,
  // Format settings
  convertTo: (n: number, singular: string, pluralName: string) =>
    `Convert ${n} ${n === 1 ? singular : pluralName} to`,
  kinds: {
    image: { singular: "image", plural: "images" },
    video: { singular: "video", plural: "videos" },
    audio: { singular: "audio file", plural: "audio files" },
  } as Record<string, { singular: string; plural: string }>,
  recommended: "Recommended",
  quality: "Quality",
  qualityHint: (q: number): string =>
    q >= 90
      ? "Best quality · larger files"
      : q >= 70
      ? "Balanced quality and size"
      : q >= 50
      ? "Smaller files · some quality loss"
      : "Smallest files · visible quality loss",
  advancedVideo: "Advanced video options",
  resolution: "Resolution",
  frameRate: "Frame rate",
  original: "Original",
  keepAudio: "Keep audio",
  keepAudioHint: "Turn off to remove the sound track",
  duration: "Duration",
  bitrate: "Bitrate",
  audioOptions: "Audio options",
  sampleRate: "Sample rate",
  channels: "Channels",
  trim: "Trim",
  trimStart: "Trim start",
  trimEnd: "Trim end",
  trimStartPlaceholder: "Start · 0:00",
  trimEndPlaceholder: "End · full length",
  trimHint: "Optional. Applies to every file in this group.",
  trimFormatError: "Use seconds (90) or minutes:seconds (1:30).",
  trimOrderError: "End must be after start.",
  normalize: "Normalize volume",
  normalizeHint: "Even out loudness (EBU R128, −16 LUFS)",
  errors: {
    "encoder-crash":
      "The video encoder crashed in this browser. Try MP4, a lower resolution, or another browser.",
    "out-of-memory":
      "Your browser ran out of memory. Try a lower resolution, a shorter clip or closing other tabs.",
    unsupported: "This file's format or codec isn't supported.",
    "no-video": "This file has no video track. Pick an audio format (MP3, WAV…) to extract its sound.",
    "no-audio": "This file has no audio track to convert.",
    "load-failed": "Couldn't load the converter. Check your connection and retry.",
    failed: "Something went wrong while converting this file.",
  } as Record<ConversionErrorCode, string>,
  retriedLight: "Retrying in light mode didn't help either.",
  errorText(error: ErrorInfo): string {
    const base =
      error.code === "failed" && error.message ? error.message : this.errors[error.code];
    return error.retriedLight ? `${base} ${this.retriedLight}` : base;
  },
  lightMode: (l: LightInfo) =>
    l.reason === "device"
      ? `Light mode for this device's memory: ${lightParts(l)}`
      : `Converted in light mode after the ${
          l.reason === "out-of-memory" ? "browser ran out of memory" : "encoder crashed"
        }: ${lightParts(l)}`,
  /** Image tools (compress, resize, crop, rotate/flip, metadata). */
  imageTools: {
    compression: "Compression",
    byQuality: "Quality",
    bySize: "Target size",
    maxFileSize: "Max file size",
    sizePresets: "Size presets",
    sizeHint: "Picks the best quality that fits. Very small targets may need a smaller size too.",
    more: "Resize, crop & more",
    active: (n: number) => `${n} on`,
    resize: "Resize",
    crop: "Crop",
    width: "Width (px)",
    height: "Height (px)",
    auto: "Auto",
    keepAspect: "Keep aspect ratio (fit inside)",
    rotateFlip: "Rotate & flip",
    rotateLeft: "Rotate left",
    rotateRight: "Rotate right",
    flipH: "Flip horizontally",
    flipV: "Flip vertically",
    rotated: (deg: number) => `Rotated ${deg}° clockwise`,
    reset: "reset",
    removeMetadata: "Remove metadata",
    removeMetadataHint: "Strips EXIF: GPS location, camera, dates",
    /** Keyed by preset value in src/config/image-tools.ts. */
    resizePresets: {
      original: "Original size",
      "3840": "4K · 3840 px",
      "2560": "2560 px",
      "1920": "Full HD · 1920 px",
      "1280": "HD · 1280 px",
      "800": "Web · 800 px",
      "320": "Thumbnail · 320 px",
      "50%": "50 %",
      "25%": "25 %",
      custom: "Custom…",
    } as Record<string, string>,
    cropPresets: {
      original: "No crop",
      "1:1": "Square · 1:1",
      "4:5": "Portrait · 4:5",
      "4:3": "4:3",
      "3:2": "3:2",
      "16:9": "Wide · 16:9",
      "9:16": "Story · 9:16",
    } as Record<string, string>,
  },
  /** Translations of option labels from formats.ts, keyed by English label. */
  optionLabels: {} as Record<string, string>,
  /** Keyed by `${kind}:${id}`; missing keys use formats.ts. */
  formatDescriptions: {} as Record<string, string>,
};

export type ConverterMessages = typeof en;

const es: ConverterMessages = {
  region: "Conversor de archivos",
  chooseFiles: "Elegí archivos para convertir",
  startOver: "Empezar de nuevo",
  addMore: "Agregar más",
  filesToConvert: "Archivos para convertir",
  outputSettings: "Opciones de salida",
  fileCount: (n) => `${n} ${plural(n, "archivo", "archivos")}`,
  tipDrop: "Tip: soltá más archivos en cualquier parte de esta tarjeta o pegalos con",
  neverLeave: "Tus archivos no salen de tu dispositivo",
  downloadReady: (n) => `Descargar ${n} ${plural(n, "listo", "listos")}`,
  downloadFile: "Descargar archivo",
  downloadAll: (n) => `Descargar todos (${n}) · .zip`,
  converting: (i, n) => `Convirtiendo ${i} de ${n}…`,
  convertingShort: "Convirtiendo…",
  convert: (n, retry) =>
    `${retry ? "Reintentar" : "Convertir"} ${n} ${plural(n, "archivo", "archivos")}`,
  dropToAdd: "Soltá para agregar archivos",
  dropHere: "Soltá tus archivos acá",
  dropAny: "Soltá imágenes, videos o audios acá",
  dropFormat: (label) => `Soltá tus archivos ${label} acá`,
  orBrowse: "o",
  browse: "buscalos en tu dispositivo",
  addMany: "— agregá todos los que quieras",
  statusConverting: (i, n) => `Convirtiendo archivo ${i} de ${n}`,
  statusReady: (n) => `${n} ${plural(n, "archivo listo", "archivos listos")} para descargar`,
  statusAdded: (n) => `${n} ${plural(n, "archivo agregado", "archivos agregados")}`,
  rejectedOne: (name) => `“${name}” no es un archivo compatible`,
  rejectedMany: (n) => `${n} archivos no son compatibles`,
  rejectedHint: (images, videos, audio) =>
    `Probá con imágenes ${images}, videos ${videos} o audios ${audio}.`,
  partial: (done, failed) => `${done} convertidos, ${failed} con error`,
  partialHint: "Revisá los archivos marcados en rojo y probá de nuevo.",
  failed: (n) => (n === 1 ? "La conversión falló" : `${n} conversiones fallaron`),
  failedHint: "Mirá el mensaje debajo de cada archivo para más detalles.",
  ready: (n) => (n === 1 ? "Tu archivo está listo" : `${n} archivos están listos`),
  readyHint: (n) =>
    n === 1 ? "Hacé clic en Descargar para guardarlo." : "Descargalos de a uno o todos juntos en un .zip.",
  zipError: "No se pudo crear la descarga",
  zipErrorHint: "Probá descargar los archivos de a uno.",
  steps: ["Agregar archivos", "Elegir formato", "Descargar"],
  progress: "Progreso de la conversión",
  completed: " (completado)",
  loadingPreview: "Cargando vista previa",
  to: "a",
  convertingFile: (name) => `Convirtiendo ${name}`,
  stale: "Cambiaste las opciones — convertí de nuevo para aplicarlas",
  queued: "Listo",
  download: "Descargar",
  downloadName: (name) => `Descargar ${name}`,
  remove: "Quitar",
  removeName: (name) => `Quitar ${name}`,
  convertTo: (n, singular, pluralName) => `Convertir ${n} ${n === 1 ? singular : pluralName} a`,
  kinds: {
    image: { singular: "imagen", plural: "imágenes" },
    video: { singular: "video", plural: "videos" },
    audio: { singular: "audio", plural: "audios" },
  },
  recommended: "Recomendado",
  quality: "Calidad",
  qualityHint: (q) =>
    q >= 90
      ? "Máxima calidad · archivos más pesados"
      : q >= 70
      ? "Equilibrio entre calidad y peso"
      : q >= 50
      ? "Archivos más livianos · algo de pérdida"
      : "Lo más liviano · pérdida visible",
  advancedVideo: "Opciones avanzadas de video",
  resolution: "Resolución",
  frameRate: "Cuadros por segundo",
  original: "Original",
  keepAudio: "Conservar audio",
  keepAudioHint: "Desactivalo para quitar el sonido",
  duration: "Duración",
  bitrate: "Bitrate",
  audioOptions: "Opciones de audio",
  sampleRate: "Frecuencia de muestreo",
  channels: "Canales",
  trim: "Recortar",
  trimStart: "Inicio del recorte",
  trimEnd: "Fin del recorte",
  trimStartPlaceholder: "Inicio · 0:00",
  trimEndPlaceholder: "Fin · duración completa",
  trimHint: "Opcional. Se aplica a todos los archivos de este grupo.",
  trimFormatError: "Usá segundos (90) o minutos:segundos (1:30).",
  trimOrderError: "El fin tiene que ser posterior al inicio.",
  normalize: "Normalizar volumen",
  normalizeHint: "Empareja el volumen (EBU R128, −16 LUFS)",
  errors: {
    "encoder-crash":
      "El codificador de video falló en este navegador. Probá con MP4, una resolución menor u otro navegador.",
    "out-of-memory":
      "Tu navegador se quedó sin memoria. Probá con una resolución menor, un clip más corto o cerrando otras pestañas.",
    unsupported: "El formato o códec de este archivo no es compatible.",
    "no-video": "Este archivo no tiene video. Elegí un formato de audio (MP3, WAV…) para extraer el sonido.",
    "no-audio": "Este archivo no tiene una pista de audio para convertir.",
    "load-failed": "No se pudo cargar el conversor. Revisá tu conexión y reintentá.",
    failed: "Algo salió mal al convertir este archivo.",
  },
  retriedLight: "Reintentar en modo liviano tampoco funcionó.",
  errorText(error) {
    const base =
      error.code === "failed" && error.message ? error.message : this.errors[error.code];
    return error.retriedLight ? `${base} ${this.retriedLight}` : base;
  },
  lightMode: (l) =>
    l.reason === "device"
      ? `Modo liviano por la memoria de este dispositivo: ${lightParts(l)}`
      : `Convertido en modo liviano porque ${
          l.reason === "out-of-memory" ? "el navegador se quedó sin memoria" : "el codificador falló"
        }: ${lightParts(l)}`,
  imageTools: {
    compression: "Compresión",
    byQuality: "Calidad",
    bySize: "Tamaño objetivo",
    maxFileSize: "Tamaño máximo del archivo",
    sizePresets: "Tamaños sugeridos",
    sizeHint: "Elige la mejor calidad que entra. Con objetivos muy chicos quizás también haya que achicar la imagen.",
    more: "Redimensionar, recortar y más",
    active: (n) => `${n} activ${n === 1 ? "o" : "os"}`,
    resize: "Redimensionar",
    crop: "Recortar",
    width: "Ancho (px)",
    height: "Alto (px)",
    auto: "Auto",
    keepAspect: "Mantener proporción (encajar)",
    rotateFlip: "Rotar y voltear",
    rotateLeft: "Rotar a la izquierda",
    rotateRight: "Rotar a la derecha",
    flipH: "Voltear horizontalmente",
    flipV: "Voltear verticalmente",
    rotated: (deg) => `Rotada ${deg}° en sentido horario`,
    reset: "restablecer",
    removeMetadata: "Quitar metadatos",
    removeMetadataHint: "Elimina EXIF: ubicación GPS, cámara, fechas",
    resizePresets: {
      original: "Tamaño original",
      "3840": "4K · 3840 px",
      "2560": "2560 px",
      "1920": "Full HD · 1920 px",
      "1280": "HD · 1280 px",
      "800": "Web · 800 px",
      "320": "Miniatura · 320 px",
      "50%": "50 %",
      "25%": "25 %",
      custom: "Personalizado…",
    },
    cropPresets: {
      original: "Sin recorte",
      "1:1": "Cuadrado · 1:1",
      "4:5": "Vertical · 4:5",
      "4:3": "4:3",
      "3:2": "3:2",
      "16:9": "Panorámico · 16:9",
      "9:16": "Historia · 9:16",
    },
  },
  optionLabels: {
    Original: "Original",
    "Auto · High quality": "Auto · Alta calidad",
    "320 kbps · Best": "320 kbps · Máxima",
    "192 kbps · Great": "192 kbps · Muy buena",
    "128 kbps · Good": "128 kbps · Buena",
    "64 kbps · Voice": "64 kbps · Voz",
    "44.1 kHz · CD": "44,1 kHz · CD",
    "22.05 kHz": "22,05 kHz",
    "16 kHz · Voice": "16 kHz · Voz",
    Stereo: "Estéreo",
    Mono: "Mono",
    "60 fps · Smooth": "60 fps · Fluido",
    "30 fps · Standard": "30 fps · Estándar",
    "24 fps · Cinematic": "24 fps · Cine",
  },
  formatDescriptions: {
    "image:webp": "Moderno y compacto",
    "image:jpg": "Funciona en todos lados",
    "image:png": "Sin pérdida",
    "image:avif": "Nueva generación, mínimo",
    "image:gif": "256 colores",
    "image:bmp": "Sin compresión",
    "image:tiff": "Imprenta y archivo",
    "image:ico": "Favicon",
    "image:mp4": "GIF → video",
    "image:webm": "GIF → video",
    "video:mp4": "Se reproduce en todos lados",
    "video:webm": "Ideal para la web",
    "video:mov": "Dispositivos Apple",
    "video:gif": "Imagen animada",
    "video:mp3": "Extraer audio",
    "video:m4a": "Extraer audio · AAC",
    "video:ogg": "Extraer audio · Vorbis",
    "video:opus": "Extraer audio · Opus",
    "video:wav": "Extraer audio · sin pérdida",
    "video:flac": "Extraer audio · sin pérdida",
    "audio:mp3": "Se reproduce en todos lados",
    "audio:m4a": "AAC · dispositivos Apple",
    "audio:ogg": "Vorbis · formato abierto",
    "audio:opus": "Ideal con bitrate bajo",
    "audio:wav": "Sin compresión",
    "audio:flac": "Sin pérdida y más liviano",
  },
};

export const CONVERTER_MESSAGES: Record<Locale, ConverterMessages> = { en, es };
