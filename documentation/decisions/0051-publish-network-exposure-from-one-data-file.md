# 0051. Publish network exposure from one data file

- Status: Proposed
- Date: 2026-12-22
- Source: https://github.com/xila-project/workspace/issues/70
- Review trigger: Each update of the pinned development release. Revisit the data file when Platforms publishes the exposure of each image with its release files.

## Context

A person who puts Xila in a product must know which interfaces each image starts, which ports listen, which hosts the system contacts and which diagnostic transports are open. These facts are spread over Platforms, Core and Applications. They depend on the Cargo features of each release build.

## Decision

`src/data/network-exposure.ts` holds the rows of each release board, with the release tag, the three source revisions and a source link for each row. The page `/reference/network-exposure/` renders one table for each board. The rows come from reading the code. The page says that no network capture confirms them.

`tests/network-exposure.test.mjs` checks that:

- the data lists the same boards as the board release of the website;
- each board has a section on the page and at least one row with a source in each group;
- each source link uses one of the recorded revisions, or names a Platforms issue;
- the Wi-Fi, multicast DNS, HTTPS client, SSH server, package installer and console transfer features match the release build of Platforms. The test reads the release commit from the Platforms checkout with `git`. It skips this check when the checkout does not hold that commit.

The test does not fail when `src/data/board-release.json` moves to a newer release. The page then shows both releases. A failing test was rejected: it would stop the automatic release update until a person reads the code again.

A comparison with Platforms `main` was rejected. A later feature change is not in the release, and the failure would stop all website pull requests. A shallow checkout of `main` thus compares the features only while `main` is at the release commit.

A generator that reads the source files was rejected. The features name the parts of an image, but they do not say which port a part opens or which host it contacts.

## Impact

- RAM, flash and CPU: no change in the firmware. The website gets one static page.
- Security: readers see the open transports of each image. The rows can be out of date after a release update. The page shows the release that it describes.
- Maintainability: a person updates the data file for each release that changes the network or diagnostic behaviour. The test compares the listed features only.
