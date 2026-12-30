import { getCollection } from "astro:content";
import type { APIRoute } from "astro";
import { findChip, listBoards } from "../../scripts/board-targets.mjs";
import { buildCatalogUrl } from "../../scripts/package-registry.mjs";
import { registryCatalog } from "../data/registry-summary";

export const GET: APIRoute = async ({ site }) => {
  const entries = await getCollection(
    "docs",
    ({ id, data }) => id !== "404" && !data.draft,
  );
  const documentation = entries
    .map(({ id, data }) => {
      const url = new URL(id && id !== "index" ? `/${id}/` : "/", site);
      return {
        title: data.title,
        description: data.description ?? "",
        url: url.href,
        markdownUrl: new URL("index.md", url).href,
      };
    })
    .sort((left, right) => left.url.localeCompare(right.url, "en"));

  const boards = listBoards().map(
    ({ identifier, name, reference, release, chip, architecture }) => ({
      identifier,
      name,
      reference: reference === true,
      available: release === true,
      architecture,
      chip,
      rustTarget: findChip(chip)!.rustTarget,
    }),
  );

  const catalog = await registryCatalog();
  const packages =
    catalog?.packages.map(({ name, summary, latestVersion, targets }) => ({
      name,
      summary,
      latestVersion,
      targets,
      url: new URL(buildCatalogUrl("/packages/", name), site).href,
    })) ?? [];

  return Response.json({
    schemaVersion: 1,
    documentation,
    boards,
    catalogVersion: catalog?.indexVersion ?? null,
    catalogComplete: catalog?.skippedItems.length === 0,
    packages,
  });
};
