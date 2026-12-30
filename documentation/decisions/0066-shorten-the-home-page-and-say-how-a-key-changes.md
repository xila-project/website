# 0066. Shorten the home page and say how a key changes

- Status: Proposed. Changes the order of the home page, the applications, the file, the trust and the short comparison of 0057, 0059 and 0061, and the three products of 0058. 0070 supersedes the large applications card of item 3 and the place of the three products of item 5, and changes items 2, 4 and 7. 0072 supersedes the switch of the products.
- Date: 2026-12-24
- Source: Recorded (https://github.com/xila-project/website/issues/374)
- Crates: none
- Review trigger: a recorded key change or package update on a board, or a photograph of a board

## Context

A design review of the live site measured the home page at 8,181 pixels in a window of 1440 pixels, and at 11,105 pixels on a phone. The home page and Why Xila made the same arguments:

- Both had the comparison of five systems.
- Both showed the greenhouse and the living room.
- The home page showed Dashboard in the first screen and again as the largest application.
- The section about one file drew the same window three times.

The review also found an argument that no landing page used: the keys can change in the field.

## Decision

1. **One comparison.** Only Why Xila has the table. The update section of the home page links to it.
2. **One section for the file and the trust.** "Build and sign your own application" has the code, the three hosts and the LVGL limit, then the signatures, then the reach of an application. The addresses `#tools` and `#how-it-works` stay. The drawings of the three windows and of the memory are gone.
3. **Applications.** Home Assistant is the large card, at its own pixels. Hardware Lab and Digits are beside it, because pins and a neural network show two more sides of the system. The other applications are names with links. The first screen has the only capture of Dashboard.
4. **Change of a key.** The trust text says that a new `root.json` replaces the repository key, and that a signed record replaces a package key, both without a firmware update. The installer of the Applications repository does both: `synchronize_root` and `rotation_records` in `executables/package/src/repository.rs`. The release image of 22 December 2026 contains them. The limits are in the same paragraph: a device of that release keeps its root key, a lost package key stops the upgrades of its package, and no key change on a board is recorded.
5. **Three products.** Why Xila shows them in one frame. Radio buttons select the capture with the stylesheet only, so the switch needs no script and works with the arrow keys. The captures share one cell, so nothing moves.
6. **Jokes.** The home page keeps the floppy disks and "Do not believe a web page. Boot it." Why Xila keeps one in the argument and one in the list of cases against Xila. Hardware and Packages lose one each.
7. **Headings.** Three headings of Why Xila and one of the home page say plainly what the section holds. The form "Two words. Two words." stays for the headline of Why Xila and the end of the home page.
8. **Spaces.** The sections of the home page have at most 64 pixels above and below, and the sections of the other landing pages at most 72 pixels.

## Impact on the design priorities

- RAM, flash memory, CPU time, security and stability: no effect on devices.
- Maintainability: three components become one, and one capture is gone.

## Alternatives that were rejected

- Use "Change a screen. Keep the firmware." as the headline of the home page: rejected again, as in 0059.
- Say that a device follows a new root key: left out. The release image of 22 December 2026 does not do it. The first image that contains Applications ebae352 does.
- Mention the change to other signature algorithms: left out. The section already names the pair of algorithms, and one argument with its limit is enough there.

## References

- [Correct the website after the reviews by role](https://github.com/xila-project/website/issues/374).
- [Registry trust model](https://github.com/xila-project/package_manager/blob/main/documentation/registry-trust.md).
