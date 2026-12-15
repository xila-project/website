import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

// Keeps the build assets of the previous deployment in the new one.
//
// GitHub Pages serves every page with `Cache-Control: max-age=600`. A browser
// can hold the HTML of a page for ten minutes after a deployment. That HTML
// names the hashed files of the previous build in `_astro/`. A deployment
// replaces the whole site, so those files are gone and the page loads without
// its stylesheet and scripts.
//
// This script copies missing `_astro/` files from the last successful
// deployment. The manifest records when each copied file was first absent
// from a build. Later deployments keep that time and drop the file after
// one hour.
//
// The copy is best effort. If the artifact is missing or expired, the script
// reports a warning and the deployment goes on without the old files.

export const ASSET_DIRECTORY = "_astro";
export const MAXIMUM_AGE_MINUTES = 60;
export const MANIFEST_NAME = "kept-assets.json";
const WORKFLOW_FILE = "deploy.yml";
const ARTIFACT_NAME = "github-pages";
const ARTIFACT_TAR = "artifact.tar";

function* walkFiles(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) yield* walkFiles(entryPath);
    else if (entry.isFile()) yield entryPath;
  }
}

/**
 * Reads the manifest of the previous build. A missing or malformed manifest
 * gives an empty object, so that every kept file gets a new removal time.
 */
function readManifest(manifestPath) {
  if (!fs.existsSync(manifestPath)) return {};
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    if (
      manifest !== null &&
      typeof manifest === "object" &&
      !Array.isArray(manifest)
    )
      return manifest;
  } catch {
    // Reported below.
  }
  console.log(
    `::warning::${MANIFEST_NAME} of the previous deployment is not valid.`,
  );
  return {};
}

/**
 * Copies missing assets from the previous build and records their removal
 * times in the new manifest. Returns the relative paths of the copied files.
 */
export function keepRecentFiles(
  previousBuild,
  currentBuild,
  now = Date.now(),
  maximumAgeMinutes = MAXIMUM_AGE_MINUTES,
) {
  const previousDirectory = path.join(previousBuild, ASSET_DIRECTORY);
  const currentDirectory = path.join(currentBuild, ASSET_DIRECTORY);
  const previousManifest = readManifest(
    path.join(previousBuild, MANIFEST_NAME),
  );
  const manifest = Object.create(null);
  const oldest = now - maximumAgeMinutes * 60_000;
  if (fs.existsSync(previousDirectory)) {
    for (const source of walkFiles(previousDirectory)) {
      const relative = path.relative(previousDirectory, source);
      const target = path.join(currentDirectory, relative);
      if (fs.existsSync(target)) continue;
      const recorded = Object.hasOwn(previousManifest, relative)
        ? previousManifest[relative]
        : undefined;
      const removalTime = Number.isFinite(recorded) ? recorded : now;
      if (removalTime < oldest) continue;
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(source, target);
      manifest[relative] = removalTime;
    }
  }
  fs.writeFileSync(
    path.join(currentBuild, MANIFEST_NAME),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  return Object.keys(manifest);
}

function runGitHub(argumentsList) {
  return execFileSync("gh", argumentsList, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  }).trim();
}

/** Downloads the last successful deployment's assets and optional manifest. */
function fetchPreviousAssets(workDirectory) {
  const runIdentifier = runGitHub([
    "run",
    "list",
    "--workflow",
    WORKFLOW_FILE,
    "--branch",
    "main",
    "--status",
    "success",
    "--limit",
    "1",
    "--json",
    "databaseId",
    "--jq",
    ".[0].databaseId // empty",
  ]);
  if (!runIdentifier) throw new Error("no successful deployment found");
  const downloadDirectory = path.join(workDirectory, "download");
  runGitHub([
    "run",
    "download",
    runIdentifier,
    "--name",
    ARTIFACT_NAME,
    "--dir",
    downloadDirectory,
  ]);
  const extractDirectory = path.join(workDirectory, "previous");
  fs.mkdirSync(extractDirectory, { recursive: true });
  const archive = path.join(downloadDirectory, ARTIFACT_TAR);
  const entries = execFileSync("tar", ["-tf", archive, "--exclude=./*/*"], {
    encoding: "utf8",
  }).split("\n");
  const members = [`./${ASSET_DIRECTORY}`];
  if (entries.includes(`./${MANIFEST_NAME}`))
    members.push(`./${MANIFEST_NAME}`);
  execFileSync("tar", ["-xf", archive, "-C", extractDirectory, ...members]);
  return extractDirectory;
}

function main() {
  const buildDirectory = path.resolve(process.argv[2] ?? "dist");
  const currentDirectory = path.join(buildDirectory, ASSET_DIRECTORY);
  if (!fs.existsSync(currentDirectory))
    throw new Error(`${currentDirectory} does not exist`);
  const workDirectory = fs.mkdtempSync(
    path.join(process.env.RUNNER_TEMP ?? os.tmpdir(), "keep-assets-"),
  );
  try {
    const previousBuild = fetchPreviousAssets(workDirectory);
    const copied = keepRecentFiles(previousBuild, buildDirectory);
    console.log(
      `Kept ${copied.length} files of the previous deployment in ${ASSET_DIRECTORY}/.`,
    );
    for (const file of copied) console.log(`  ${file}`);
  } catch (error) {
    // A missing or expired artifact must not stop a deployment.
    console.log(
      `::warning::The assets of the previous deployment are not kept: ${error.message}`,
    );
  } finally {
    fs.rmSync(workDirectory, { recursive: true, force: true });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
