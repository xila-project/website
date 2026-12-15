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
// This script copies the files of `_astro/` from the artifact of the last
// successful deployment into the new build, unless the new build has a file
// with the same name. A copied file keeps its modification time, which is the
// time of the build that made it. A file older than the maximum age is not
// copied, so a file that no page uses leaves the site after one hour. Two
// deployments within ten minutes also work: the previous artifact holds the
// files that it copied from the one before.
//
// The copy is best effort. If the artifact is missing or expired, the script
// reports a warning and the deployment goes on without the old files.

export const ASSET_DIRECTORY = "_astro";
export const MAXIMUM_AGE_MINUTES = 60;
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
 * Copies the files of `previousDirectory` that are not in `currentDirectory`
 * and that are not older than `maximumAgeMinutes` at `now`. Returns the
 * relative paths of the copied files.
 */
export function keepRecentFiles(
  previousDirectory,
  currentDirectory,
  now = Date.now(),
  maximumAgeMinutes = MAXIMUM_AGE_MINUTES,
) {
  const copied = [];
  if (!fs.existsSync(previousDirectory)) return copied;
  const oldest = now - maximumAgeMinutes * 60_000;
  for (const source of walkFiles(previousDirectory)) {
    const relative = path.relative(previousDirectory, source);
    const target = path.join(currentDirectory, relative);
    if (fs.existsSync(target)) continue;
    const { mtime } = fs.statSync(source);
    if (mtime.getTime() < oldest) continue;
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(source, target);
    fs.utimesSync(target, mtime, mtime);
    copied.push(relative);
  }
  return copied;
}

function runGitHub(argumentsList) {
  return execFileSync("gh", argumentsList, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  }).trim();
}

/** Downloads the artifact of the last successful deployment and extracts `_astro/`. */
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
  execFileSync("tar", [
    "-xf",
    path.join(downloadDirectory, ARTIFACT_TAR),
    "-C",
    extractDirectory,
    `./${ASSET_DIRECTORY}`,
  ]);
  return path.join(extractDirectory, ASSET_DIRECTORY);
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
    const previousDirectory = fetchPreviousAssets(workDirectory);
    const copied = keepRecentFiles(previousDirectory, currentDirectory);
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
