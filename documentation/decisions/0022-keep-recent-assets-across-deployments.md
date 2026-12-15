# 0022. Keep the recent assets of the previous deployment

- Status: Accepted
- Date: 2026-12-15
- Source: Recorded (https://github.com/xila-project/website/issues/259)
- Crates: none
- Review trigger: GitHub Pages lets a site set its cache headers, the site moves to another host, or a gap of more than 90 days between deployments prevents the workflow from recovering the previous assets

## Context

GitHub Pages sends `Cache-Control: max-age=600` with every page. A browser can keep the HTML of a page for 10 minutes. That HTML names the hashed files of its build in `_astro/`. A deployment replaces the whole site, so those files return 404 and the cached page loads without its stylesheet and scripts. Deployments are frequent: six ran in 18 minutes on 2026-12-15.

## Decision

Before the upload, the deployment workflow runs `scripts/keep-recent-assets.mjs`. The script downloads the artifact of the last successful deployment. It copies `_astro/` files that the new build does not contain. For each file that the previous build produced, it records the current time as the removal time in `dist/kept-assets.json`. If the previous manifest already records a removal time for a file, the script keeps that time and copies the file only while the removal time is at most 60 minutes old. If the previous artifact has no manifest, the script treats all its files as files from that build.

The workflow retains the Pages artifact for 90 days. After a gap of more than 90 days between deployments, the previous artifact expires. When the artifact is missing or expired, the step reports a warning and the deployment continues.

## Impact on the design priorities

- RAM, flash memory and CPU time: no effect on devices.
- Security and stability: the build job uses the `actions: read` permission to list runs and download an artifact. A missing or expired artifact never stops a deployment.
- Maintainability: one script, its tests and a manifest in the Pages artifact.

## Alternatives that were rejected

- Inlining all stylesheets with `build.inlineStylesheets`: the scripts still return 404, and every page grows by about 35 KB after gzip with no shared cache.
- Fetching the files that the live pages name: a page from two builds ago names files that the live site no longer names, and the script needs many requests.
- A cache layer in front of the site: a new service for a problem of ten minutes.

## Consequences

- A file leaves the site on the first deployment more than one hour after the deployment that replaced it. Cached pages can still load their assets across multiple deployments during that hour.
- The `static.files` of the Rust API pages under `/api/` are not covered. Their names change only with the rustdoc version.

## References

- `.github/workflows/deploy.yml`, `scripts/keep-recent-assets.mjs`, `tests/keep-recent-assets.test.mjs`.
- https://github.com/xila-project/website/issues/259.
