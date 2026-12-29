# 0053. Select the WT32-SC01 Plus first and state the limits of each image

- Status: Proposed, with the flasher parts superseded by 0073
- Date: 2026-12-22
- Source: Recorded (https://github.com/xila-project/website/issues/374)
- Crates: none
- Review trigger: a release changes the package transfer of an image, another tested board gets Wi-Fi, or a generic image runs on a board

## Context

The flasher selected the WT32-SC01, because it is the first board of the target list. This board has no Wi-Fi in Xila, and its release image cannot receive a package. A maker who wants a Home Assistant panel could take the first selected board for the recommended one.

The card of each board listed the Cargo features of the default build. Four images have the package installer and no way to receive a package: the WT32-SC01 and the generic images of the ESP32, ESP32-S3 and ESP32-C6. Their cards promised "Offline package install".

## Decision

- **First board.** The flasher selects the board with `recommended` in `scripts/board-targets.mjs`. This is the WT32-SC01 Plus: it has a hardware result, a screen, Wi-Fi and a way to receive a package. A link to a board and a stored choice still come first. If the release has no files for the recommended board, the flasher selects the first available one.
- **Package installation.** A card shows "Offline package install" only if the image can receive a package. `receivesPackages` in `src/data/hardware.ts` decides this from the release data of [record 0051](0051-publish-network-exposure-from-one-data-file.md): verified HTTPS, console file transfer or a microSD card. A release that adds a transfer changes the cards and the texts with its data. Other images show "Package transfer coming soon".
- **Shell only.** An image that holds no application and cannot receive one shows "WebAssembly engine", not "WebAssembly applications".
- **Limits before Install.** The panel of an image states these limits above the Install button. It also says if nobody has run the image on a real board. This text replaces the tag "Board test coming soon" of [record 0046](0046-offer-generic-boards-for-each-espressif-chip.md).
- **Choice of a board.** The hardware page names a board for each of four projects. It gives no prices, because they change and depend on the shop.

## Impact on the design priorities

- RAM, flash memory and CPU time of the board: no change.
- Page weight: text only.
- Security and stability: nanoflash still compares the chip before it writes. A generic ESP32-S3 board has the chip of the WT32-SC01 Plus, so this check does not find that mistake. The same was true for the ESP32 and the WT32-SC01.
- Maintainability: one function decides for the flasher, the hardware page and the reference.

## Alternatives that were rejected

- Select no board. This is the safest start, but the page then shows no action and no card until the reader finds a board in the list.
- Move the ESP32-S3 before the ESP32 in the target list. The order of the list would then hide a recommendation.
- Write the limits in the text of each board. The text would stay wrong after a release that adds a transfer.
