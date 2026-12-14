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
  dropImagesOrVideos: "Drop images or videos here",
  dropFormat: (label: string) => `Drop ${label} files here`,
  orBrowse: "or",
  browse: "browse your device",
  addMany: "— add as many as you like",
  statusConverting: (i: number, n: number) => `Converting file ${i} of ${n}`,
  statusReady: (n: number) => `${n} ${plural(n, "file", "files")} ready to download`,
  statusAdded: (n: number) => `${n} ${plural(n, "file", "files")} added`,
  rejectedOne: (name: string) => `“${name}” isn't a supported file`,
  rejectedMany: (n: number) => `${n} files aren't supported`,
  rejectedHint: (images: string, videos: string) => `Try ${images} images or ${videos} videos.`,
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
  dropImagesOrVideos: "Soltá imágenes o videos acá",
  dropFormat: (label) => `Soltá tus archivos ${label} acá`,
  orBrowse: "o",
  browse: "buscalos en tu dispositivo",
  addMany: "— agregá todos los que quieras",
  statusConverting: (i, n) => `Convirtiendo archivo ${i} de ${n}`,
  statusReady: (n) => `${n} ${plural(n, "archivo listo", "archivos listos")} para descargar`,
  statusAdded: (n) => `${n} ${plural(n, "archivo agregado", "archivos agregados")}`,
  rejectedOne: (name) => `“${name}” no es un archivo compatible`,
  rejectedMany: (n) => `${n} archivos no son compatibles`,
  rejectedHint: (images, videos) => `Probá con imágenes ${images} o videos ${videos}.`,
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
  },
};

export const CONVERTER_MESSAGES: Record<Locale, ConverterMessages> = { en, es };
