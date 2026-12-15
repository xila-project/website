# 0022. Keep the recent assets of the previous deployment

- Status: Accepted
- Date: 2026-12-15
- Source: Recorded (https://github.com/xila-project/website/issues/259)
- Crates: none
- Review trigger: GitHub Pages lets a site set its cache headers, or the site moves to another host

## Context

GitHub Pages sends `Cache-Control: max-age=600` with every page. A browser can keep the HTML of a page for 10 minutes. That HTML names the hashed files of its build in `_astro/`. A deployment replaces the whole site, so those files return 404 and the cached page loads without its stylesheet and scripts. Deployments are frequent: six ran in 18 minutes on 2026-12-15.

## Decision

Before the upload, the deployment workflow runs `scripts/keep-recent-assets.mjs`. The script downloads the artifact of the last successful deployment and copies its `_astro/` files into the new build. It copies a file only when the new build has no file with the same name and the file is less than 60 minutes old. A copied file keeps the modification time of the build that made it. The previous artifact holds the files that it copied, so two deployments within 10 minutes also work. The step is best effort: when the artifact is missing or expired, it reports a warning and the deployment goes on.

## Impact on the design priorities

- RAM, flash memory and CPU time: no effect on devices.
- Security and stability: the workflow gets the `actions: read` permission to list runs and download an artifact. A missing or expired artifact never stops a deployment.
- Maintainability: one script of about 100 lines and its test. The step took 6.5 seconds on a developer machine, most of it the download of the 23 MB artifact.

## Alternatives that were rejected

- Inlining all stylesheets with `build.inlineStylesheets`: the scripts still return 404, and every page grows by about 35 KB after gzip with no shared cache.
- Fetching the files that the live pages name: a page from two builds ago names files that the live site no longer names, and the script needs many requests.
- A cache layer in front of the site: a new service for a problem of ten minutes.

## Consequences

- The site can hold the `_astro/` files of the builds of the last 60 minutes. A file that two builds share is not copied.
- The `static.files` of the Rust API pages under `/api/` are not covered. Their names change only with the rustdoc version.
- The 1 day retention of the Pages artifact is enough: the script only needs the last deployment.

## References

- `.github/workflows/deploy.yml`, `scripts/keep-recent-assets.mjs`, `tests/keep-recent-assets.test.mjs`.
- https://github.com/xila-project/website/issues/259.
