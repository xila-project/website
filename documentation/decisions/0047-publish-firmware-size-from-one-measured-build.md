# 0047. Publish firmware size from one measured build

- Status: Proposed
- Date: 2026-12-21
- Source: https://github.com/xila-project/website/issues/338
- Review trigger: Each Platforms release. Revisit the snapshot format when Platforms publishes permanent, versioned reports.

## Context

The Platforms size budget file contains limits and historical measurements. The measurements in the reasons for the limits can refer to different builds of one board. Platforms CI publishes actual image size and static RAM in JSON reports from the same commit.

## Decision

Run `node scripts/firmware-measurements.mjs <run id>` with GitHub CLI access and a scratch directory in `TMPDIR`. The generator downloads the size reports from a successful Platforms CI run on `main` and writes `src/data/firmware-measurements.json`. It records the revision, run date and CI job for each linked build. Board metadata records the feature selection and primary heap reservation from the corresponding source. Check this metadata against the selected Platforms revision before committing a new snapshot.

The reference table renders the partition capacity, RAM region and the part of static RAM that the primary heap occupies. On targets that use a linker gap for the heap, show a size estimate. Use a keyboard-focusable scrolling region to keep the table readable on narrow screens.

## Impact

The build renders an HTML table. The browser requests no extra data. CI artifacts expire after 30 days. The website can still build from the snapshot. A later Platforms build can have different sizes or features.
