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
import {
  DEFAULT_FETCH_CONCURRENCY,
  fetchPackageEntries,
  fetchRegistryCatalog,
  mapWithConcurrency,
} from "../../scripts/package-registry.mjs";

export interface RegistrySummary {
  /** Number of packages in the catalog summary, one per package name. */
  packageCount: number;
}

/** Archive size of the latest version of one package. */
export interface ArchiveSize {
  version: string;
  /** Size of the `.xpk` archive in bytes. */
  size: number;
}

type Catalog = Awaited<ReturnType<typeof fetchRegistryCatalog>>;

let catalog: Promise<Catalog | undefined> | undefined;
let archiveSizes: Promise<Record<string, ArchiveSize>> | undefined;

async function readCatalog(): Promise<Catalog | undefined> {
  try {
    return await fetchRegistryCatalog({
      signal: AbortSignal.timeout(30_000),
    });
  } catch (error) {
    console.warn(
      `[registry-summary] The registry catalog cannot be read, so the site has no package snapshot: ${error instanceof Error ? error.message : error}`,
    );
    return undefined;
  }
}

/** Share the same snapshot with the static index and the HTML pages. */
export function registryCatalog(): Promise<Catalog | undefined> {
  return (catalog ??= readCatalog());
}

export async function registrySummary(): Promise<RegistrySummary | undefined> {
  const result = await registryCatalog();
  return result && { packageCount: result.packages.length };
}

/*
 * The catalog summary has no archive size, so the build reads the registry
 * entry of the latest version of each package: one request per package and
 * per build, not per page view. A package whose entry cannot be read gets no
 * size. A size in the catalog summary would remove this step
 * (https://github.com/xila-project/package_manager/issues/147).
 */
async function readArchiveSizes(): Promise<Record<string, ArchiveSize>> {
  const result = await registryCatalog();
  const sizes: Record<string, ArchiveSize> = {};
  await mapWithConcurrency(
    result?.packages ?? [],
    DEFAULT_FETCH_CONCURRENCY,
    async (catalogPackage) => {
      try {
        const { entries } = await fetchPackageEntries({
          catalogPackage: {
            ...catalogPackage,
            versions: [catalogPackage.latestVersion],
          },
          signal: AbortSignal.timeout(30_000),
        });
        const entry = entries.find(
          (item) =>
            item.name === catalogPackage.name &&
            item.version === catalogPackage.latestVersion,
        );
        if (entry) {
          sizes[entry.name] = {
            version: entry.version,
            size: entry.archive.size,
          };
        }
      } catch (error) {
        console.warn(
          `[registry-summary] The entry of ${catalogPackage.name} cannot be read, so its card shows no size: ${error instanceof Error ? error.message : error}`,
        );
      }
    },
  );
  return sizes;
}

/** Reads the archive size of the latest version of each package once per build. */
export function registryArchiveSizes(): Promise<Record<string, ArchiveSize>> {
  archiveSizes ??= readArchiveSizes();
  return archiveSizes;
}
