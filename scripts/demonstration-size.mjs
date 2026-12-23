// The size of the first download of the browser demonstration.
//
// The home page starts the demonstration after a click and says how much the
// click downloads. The size changes with each deployment of Platforms, so the
// build asks the server instead of keeping a number.

/** The disk image. The script of the demonstration loads it, not its page. */
const DISK_IMAGE = "seed.img";

/** The files that the HTML of the demonstration names, as absolute URLs. */
export function demonstrationFiles(html, address) {
  const files = new Set([new URL(DISK_IMAGE, address).href]);
  for (const [tag] of html.matchAll(/<(?:link|script|img)\b[^>]*>/gi)) {
    const reference = tag.match(/\s(?:href|src)="([^"]+)"/i)?.[1];
    if (!reference) continue;
    const url = new URL(reference, address);
    if (url.origin === new URL(address).origin) files.add(url.href);
  }
  return [...files];
}

/**
 * The compressed size in bytes. It throws when one size is unknown, because a
 * sum without the WebAssembly file or the disk image would mislead.
 */
export async function demonstrationSize(address, request = fetch) {
  const signal = AbortSignal.timeout(30_000);
  const page = await request(address, { signal });
  if (!page.ok) throw new Error(`${address} answers ${page.status}`);
  const files = demonstrationFiles(await page.text(), address);
  // Another page at the same address would give the size of the disk image only.
  if (!files.some((file) => new URL(file).pathname.endsWith(".wasm")))
    throw new Error(`${address} names no WebAssembly file`);
  const sizes = await Promise.all(
    files.map(async (file) => {
      const answer = await request(file, {
        method: "HEAD",
        headers: { "accept-encoding": "gzip" },
        signal,
      });
      const size = Number(answer.headers.get("content-length"));
      if (!answer.ok || !size) throw new Error(`${file} has no known size`);
      return size;
    }),
  );
  return sizes.reduce((sum, size) => sum + size, 0);
}
