import type { QueueItem } from "./use-conversion-queue";

export function triggerDownload(url: string, name: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/** Ensure names inside the zip are unique: photo.webp, photo (2).webp… */
function uniqueNames(names: string[]) {
  const seen = new Map<string, number>();
  return names.map((name) => {
    const count = seen.get(name) ?? 0;
    seen.set(name, count + 1);
    if (count === 0) return name;
    const dot = name.lastIndexOf(".");
    return dot === -1
      ? `${name} (${count + 1})`
      : `${name.slice(0, dot)} (${count + 1})${name.slice(dot)}`;
  });
}

/** Downloads one file directly, or several bundled in a .zip. */
export async function downloadAll(items: QueueItem[]) {
  const ready = items.filter((i) => i.result);
  if (ready.length === 0) return;
  if (ready.length === 1) {
    const { url, name } = ready[0].result!;
    triggerDownload(url, name);
    return;
  }

  const { zip } = await import("fflate");
  const names = uniqueNames(ready.map((i) => i.result!.name));
  const entries: Record<string, Uint8Array> = {};
  await Promise.all(
    ready.map(async (item, index) => {
      entries[names[index]] = new Uint8Array(
        await item.result!.blob.arrayBuffer()
      );
    })
  );

  const data = await new Promise<Uint8Array<ArrayBuffer>>((resolve, reject) =>
    // Media is already compressed, so just store it (fast, no CPU spike).
    // fflate always allocates a fresh (non-shared) ArrayBuffer.
    zip(entries, { level: 0 }, (err, out) =>
      err ? reject(err) : resolve(out as Uint8Array<ArrayBuffer>)
    )
  );
  const url = URL.createObjectURL(new Blob([data], { type: "application/zip" }));
  triggerDownload(url, "wasmify-converted.zip");
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${value.toFixed(value < 10 ? 1 : 0)} ${units[unit]}`;
}
