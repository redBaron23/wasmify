export type FileType = "video" | "image" | "audio";
export type ConversionStatus =
  | "idle"
  | "preparing"
  | "converting"
  | "done"
  | "error";
