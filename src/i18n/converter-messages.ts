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
