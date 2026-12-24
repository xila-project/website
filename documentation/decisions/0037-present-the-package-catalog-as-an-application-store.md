# 0037. Present the package catalog as an application store

- Status: Proposed. 0059 supersedes the first screen, the order and the actions of a card. 0064 changes the card action, the package page and the last tile.
- Date: 2026-12-20
- Source: Recorded (https://github.com/xila-project/website/issues/310)
- Crates: none (the key fingerprint reproduces `trust::fingerprint` of `xila-package-manager`)
- Review trigger: the registry catalog summary supplies keys, sizes or application previews, or `trust::fingerprint` changes its input or its output format.

## Context

The catalog lists packages from the live registry (record 0014). On 20 December 2026, the registry listed 13 packages. None had a presentation document. The build already reads the latest entry for each archive size.

A card needs more than an identifier. A reader must see what the application is, what it runs on, how large it is and who signed it. A reader who installs from a device must also be able to compare the signer with what the device prints.

## Decision

### Titles, labels and filters

- Derive the title from the last part of the identifier. Keep the full identifier beside it.
- Show the runtime and the version on each card.
- Offer the target and namespace filters only when there is a choice.
- Keep the common fields and the source of the measurements under **Registry data**.
- Give each card a heading element (`h3`) that holds the title link. A screen reader user can then move between cards by heading. A visually hidden `h2` names the list.

### Previews and README

- Use the browser captures of record 0025 for the preview selector. Offer a capture only when the live catalog lists its package. The capture shows the browser demonstration and can differ from a release.
- The release README follows record 0035. Show it after the installation options and before the entry fields.

### Key fingerprint

- Show the fingerprint of the package key with each archive size. Read both from the same entry. Hide both when the live version differs from the build.
- Compute the fingerprint at build time in the same way as `trust::fingerprint` of `package_manager`: the first 16 bytes of the SHA-256 of the framed key, as eight groups of four hexadecimal digits separated by spaces. The framed key is the suite byte followed by the decoded key payload. The suite byte is 1 for `ed25519` and 5 for `ed25519+slh-dsa-sha2-128s`.
- The card shows the first two groups. The title of the value shows all eight groups.
- Test the function with the output of `xila-package registry fingerprint` for the package key of `dev.xila.calculator` 0.6.0 and for an Ed25519 key.
- Keep the suite, the full key and the generation in the detail view.
- A fingerprint is a visual aid. It does not authenticate a package. The device verifies signatures and file hashes during installation.

## Design priorities

- RAM and flash memory: none. The website does not run on the device.
- CPU time: the build hashes one short value for each package. The browser does no additional work.
- Security and stability: the card shows the same notation as the device and the desktop tool, so a reader can compare the values. The suite mapping is a copy of `verification::Suite` and a new suite needs a new entry. An unknown suite makes the build skip the fingerprint of that package, and a warning names the package.
- Maintainability: one function and one test vector replace an ad hoc prefix.

## Rejected alternatives

- Show the first 12 base64 characters of the key. No Xila tool prints this notation. For the hybrid suite, the characters cover only part of the Ed25519 half and say nothing about the suite.
- Fetch each key in the browser. This restores the request cost that record 0014 removed.
- Wait for the fingerprint in the catalog summary (https://github.com/xila-project/package_manager/issues/147). This keeps the suite mapping in `package_manager`. Revisit when the summary supplies it.
- Load every README to find previews. This needs extra requests.

## Consequences

The list makes no additional registry requests. A missing build entry leaves the live package searchable. A new capture requires a website change.

## Update on 21 December 2026

[Issue 337](https://github.com/xila-project/website/issues/337) replaces the four-application selector and desk initials with browser captures on the cards and detail pages. A filtered list keeps the previews. All captures use the same 3:2 frame. The detail page shows up to 480 by 320 pixels. The browser loads each capture as it approaches the viewport. The source is [the browser demonstration](../../public/screens/README.md). A missing or failed capture leaves a neutral frame.

Match a capture by the full package identifier. A package without a capture has no preview frame. Show additional requirements only for the versions checked against the application READMEs at [Applications a72caea](https://github.com/xila-project/applications/tree/a72caea9352dffd59565b77ba165d87a6bdb7fdf/executables). For example, Dashboard needs a network connection to Grafana. It can use Wi-Fi, but the application does not require that particular interface. The Dashboard, Home Assistant and Weather captures show sample data, and the page says so.

A card holds the capture, the title, the summary, the requirements, one line with the version, the compatible Xila version and the archive size, and one action: **Copy install command**. The title is larger than the summary. The identifier, the namespace, the target, the license and the key fingerprint move to the package details. This replaces the card fields and the card fingerprint of the decision above. The size bars are removed: a reader took them for download progress. A compatible version reads `Xila 0.1`, not `Xila >= 0.1`: before 1.0, a package runs only on the minor version that it declares (`compatible` in `crates/manifest/src/xila_version.rs` of `package_manager`). The detail view states the rule in words, for example "Runs on Xila 0.1 releases only", and links the board flasher for a Xila image. The requirements line links the README of the application in Applications, which gives the setup.

On a narrow screen the cards come first. Above the grid there are only the search field, the count and one installation sentence. **Registry data** and **Submit a package** follow the grid. **Registry data** holds the index date, the source of the previews and the date of the archive sizes.

The page leads with the installation route that works today: offline installation with `sudo package install <archive> --public-key <key file>`. The publisher creates the key file with `xila-package key generate`. The detail view shows the package key, so the reader can compare it with the key file. The registry command, `sudo package install <name>`, needs a runtime with verified HTTPS (the "Verified HTTPS" section of the Platforms native example README): the example mounts the HTTPS client only when `XILA_TLS_ANCHOR_PUBLIC_KEY` names a trust store publisher key, and no release includes the official key yet (platforms#186). The Linux runtime of the tutorials starts with `--no-network`, so the page does not send readers there for the registry command. The connected board panel uploads the archive and runs `package install ARCHIVE` on the board. That command checks the archive against its registry entry over verified HTTPS, and no published board image includes the verified HTTPS client yet: a board build includes it only when a trust store publisher key is set (platforms#186). Until a pinned development release includes it, the panel shows a **Coming soon** tag and no form (`CONNECTED_INSTALL_READY` in `scripts/board-package-panel.mjs`). A browser without Web Serial shows no connected board panel, and the installation sentence above the grid does not mention the connected board. The release README of record 0035 precedes the installation forms. It keeps its size and digest checks.

A failed request for the catalog, the package entries or the README shows one sentence: "Could not load <name>. Check your connection and retry." A server error (HTTP 5xx) counts as a failed request. When the request succeeds but the page cannot read the data, the second sentence is "The registry returned data that this page cannot read." The error text and a link to the registry are in a closed **Diagnostics** disclosure. After a retry the focus goes to Retry if the request fails again. If it succeeds, the focus goes to the search field, to the package heading when the address selects a package, or to the README. The loading placeholders have the structure of a card.

The website adds no device code. A new package needs no website change to appear. Review the additional requirements when the application version changes.

## Update on 22 December 2026

The WT32-SC01 Plus image in development release `development-2026-12-22-55a8ca2d63` includes verified HTTPS and signed trust anchors. The catalog links to the [board registry installation status](../../src/content/docs/reference/supported-hardware.mdx#registry-installation-on-boards). The connected board panel still shows **Coming soon** while registry installation and updates wait for a hardware test ([Platforms issue 186](https://github.com/xila-project/platforms/issues/186)).

## Update on 23 December 2026, the size of an update

A visitor sees the cost of one update before the list: the default firmware of the WT32-SC01 Plus next to the archives of all packages, to the same scale.
The archive sizes come from the registry when the site builds.
The firmware size comes from `src/data/firmware-measurements.json`, as on the home page and on Firmware size.
It excludes verified HTTPS and the storage image. The image of the development release has 3,819,680 bytes, because it includes verified HTTPS. The smaller value is the more careful one for this comparison.
Without the registry, the page shows no figure.
The figure is in the list view, so an open package hides it.
On a narrow screen, the two bars and their explanation are above the search field. This changes the rule that only the search field, the count and the installation sentence come before the cards.
The title says what the catalog is for. The menus keep the label "Packages".

## Update on 23 December 2026, requirements that stay current

Each card said "Check the application documentation for requirements", because the registry had newer versions than `src/data/package-previews.ts`.
This update replaces the rule that a requirement shows only for the exact version that was read.

- A requirement stays for the patch versions of the same minor version. For another minor version, the card shows no requirement. The limits and the setup still belong to one exact version.
- The card has no README link. The package page has the README of the release and the link to the source.
- A test compares each row with the registry snapshot of the build. A missing or older row gives a warning in a pull request and in a deployment. The weekly run of `check.yml` fails on it. A new package version thus never blocks the site, and the maintainer gets one failed run each week until someone reads the new README.
- An application without a useful capture shows some of its default keys. The browser demonstration has no keyboard emulation, so all controls of Shortcuts are disabled there.
