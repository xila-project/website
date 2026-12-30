/*
 * The two faces of the site and their licenses, from the package of the shared
 * parts. Their names stay the same in each build, so the API pages and the
 * preload links can name them.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { APIRoute } from "astro";

const SOURCE = path.resolve("node_modules/xila-web-interface/src");
const files = [
  path.join(SOURCE, "styles/fonts.css"),
  ...readdirSync(path.join(SOURCE, "fonts")).map((name) =>
    path.join(SOURCE, "fonts", name),
  ),
];

export const getStaticPaths = () =>
  files.map((file) => ({
    params: { file: path.basename(file) },
    props: { file },
  }));

export const GET: APIRoute<{ file: string }> = ({ props }) =>
  new Response(readFileSync(props.file));
