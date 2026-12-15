/*
 * Numbers of the package registry for the static pages, read once per
 * website build from the catalog summary that the package catalog reads in
 * the browser (decision record 0014). The value is as new as the last
 * deployment.
 *
 * When the registry cannot be read, the build continues without the numbers
 * and prints a warning: a page then leaves the number out instead of showing
 * an old one.
 */
import { fetchRegistryCatalog } from "../../scripts/package-registry.mjs";

export interface RegistrySummary {
  /** Number of packages in the catalog summary, one per package name. */
  packageCount: number;
}

let summary: Promise<RegistrySummary | undefined> | undefined;

async function readRegistrySummary(): Promise<RegistrySummary | undefined> {
  try {
    const catalog = await fetchRegistryCatalog({
      signal: AbortSignal.timeout(30_000),
    });
    return { packageCount: catalog.packages.length };
  } catch (error) {
    console.warn(
      `[registry-summary] The registry catalog cannot be read, so the pages show no package count: ${error instanceof Error ? error.message : error}`,
    );
    return undefined;
  }
}

/** Reads the catalog summary once per build. */
export function registrySummary(): Promise<RegistrySummary | undefined> {
  summary ??= readRegistrySummary();
  return summary;
}
