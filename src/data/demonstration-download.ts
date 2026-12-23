/*
 * The size of the first download of the browser demonstration, read once per
 * build. When the server cannot be read, the build continues and the page
 * leaves the size out.
 */
import { demonstrationSize } from "../../scripts/demonstration-size.mjs";
import { formatBinarySize } from "../../scripts/package-registry.mjs";
import { DEFAULT_LOCALE, DEMONSTRATION_LOCALES } from "./demonstration-locales";

/** The demonstration in the default language, on the Platforms site. */
export const DEMONSTRATION_ADDRESS = DEMONSTRATION_LOCALES.find(
  ({ code }) => code === DEFAULT_LOCALE,
)!.href;

let size: Promise<string | undefined> | undefined;

async function read(): Promise<string | undefined> {
  try {
    return formatBinarySize(await demonstrationSize(DEMONSTRATION_ADDRESS));
  } catch (error) {
    console.warn(
      `[demonstration-download] The size of the demonstration cannot be read, so the home page does not show it: ${error instanceof Error ? error.message : error}`,
    );
    return undefined;
  }
}

/** The compressed size with its unit, for example "2.5 MiB". */
export function demonstrationDownload(): Promise<string | undefined> {
  return (size ??= read());
}
