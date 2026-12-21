# 0047. Publish firmware size from one measured build

- Status: Proposed
- Date: 2026-12-21
- Source: https://github.com/xila-project/website/issues/338
- Review trigger: Platforms publishes a permanent, versioned size report for each release.

## Context

The Platforms size budget file contains limits and historical measurements. The measurements in the reasons for the limits can refer to different builds of one board. Platforms CI publishes actual image size and static RAM in JSON reports from the same commit.

## Decision

Keep a snapshot of the measured fields in `src/data/firmware-measurements.json`, with the revision, build date and CI job identifiers. The reference page generates its table from the snapshot. Link each row to the board manifest and CI job. Resolve physical board names from the existing flasher target list.

The website build needs no access to the CI artifacts after the snapshot is recorded. Keep the date and revision visible when updating the snapshot, and take both measurements for a row from the same report. Update the snapshot when a new set of measured releases is ready to document.

## Impact

The build renders an HTML table. The browser requests no extra data. A historical CI artifact can expire, while its measurement and source revision remain in the website repository.
