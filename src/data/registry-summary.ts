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
  packageKeyFingerprint,
} from "../../scripts/package-registry.mjs";

export interface RegistrySummary {
  /** Number of packages in the catalog summary, one per package name. */
  packageCount: number;
  /**
   * Size of the latest archive of each package together, in bytes. It is not
   * set when the size of one package is unknown.
   */
  totalSize?: number;
}

/** Archive size and key fingerprint of the latest version of one package. */
export interface CardFacts {
  version: string;
  /** Size of the `.xpk` archive in bytes. */
  size: number;
  /**
   * Fingerprint of the package key, as `xila-package registry fingerprint`
   * prints it: eight groups of four hexadecimal digits.
   */
  keyFingerprint: string;
}

type Catalog = Awaited<ReturnType<typeof fetchRegistryCatalog>>;

let catalog: Promise<Catalog | undefined> | undefined;
let cardFacts: Promise<Record<string, CardFacts>> | undefined;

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
  if (!result) return undefined;
  const packageCount = result.packages.length;
  const sizes = Object.values(await registryCardFacts()).map(
    ({ size }) => size,
  );
  return {
    packageCount,
    totalSize:
      sizes.length === packageCount
        ? sizes.reduce((sum, size) => sum + size, 0)
        : undefined,
  };
}

/*
 * The catalog summary has no archive size, so the build reads the registry
 * entry of the latest version of each package: one request per package and
 * per build, not per page view. A package whose entry cannot be read gets no
 * size or key fingerprint. Size and key data in the catalog summary would remove this step
 * (https://github.com/xila-project/package_manager/issues/147).
 */
async function readCardFacts(): Promise<Record<string, CardFacts>> {
  const result = await registryCatalog();
  const facts: Record<string, CardFacts> = {};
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
          facts[entry.name] = {
            version: entry.version,
            size: entry.archive.size,
            keyFingerprint: packageKeyFingerprint(
              `${entry.packageKey.suite}:${entry.packageKey.publicKey}`,
            ),
          };
        }
      } catch (error) {
        console.warn(
          `[registry-summary] The entry of ${catalogPackage.name} cannot be read, so its card shows no size or key fingerprint: ${error instanceof Error ? error.message : error}`,
        );
      }
    },
  );
  // The requests end in any order. Sort the names, so that two builds of the
  // same catalog give the same page.
  return Object.fromEntries(
    Object.entries(facts).sort(([left], [right]) => (left < right ? -1 : 1)),
  );
}

/** Reads the card data of the latest version of each package once per build. */
export function registryCardFacts(): Promise<Record<string, CardFacts>> {
  cardFacts ??= readCardFacts();
  return cardFacts;
}
