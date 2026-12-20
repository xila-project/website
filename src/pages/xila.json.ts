import { getCollection } from "astro:content";
import type { APIRoute } from "astro";
import { readStagedRelease } from "../../scripts/board-release.mjs";
import { targetTree } from "../../scripts/board-targets.mjs";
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

  const boards = targetTree(readStagedRelease()?.boards).flatMap(
    (architecture) =>
      architecture.chips.flatMap((chip) =>
        chip.boards.map((board) => ({
          ...board,
          architecture: architecture.identifier,
          chip: chip.identifier,
          rustTarget: chip.rustTarget,
        })),
      ),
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
