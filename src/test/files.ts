/** Builds an in-memory File; the content is irrelevant for format detection. */
export function fakeFile(name: string, type = "", size = 4): File {
  return new File([new Uint8Array(size)], name, { type });
}
