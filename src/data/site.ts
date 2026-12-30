/*
 * The links of the header, of its menu and of the footer (decision record 0072).
 * The directory of the footer has each page that the menus of the earlier
 * header had, so no page lost its link.
 */
import { CONTACT } from "./contact.ts";
import { BOARD_FLASHER_PAGE } from "./demonstration-entries.ts";
import { DEMONSTRATION_PAGE } from "./demonstration-locales.ts";

export const GITHUB = "https://github.com/xila-project";
export const MATRIX = "https://matrix.to/#/#xila:anneraud.fr";

/** `below` has the other pages that belong to the link. */
export const HEADER = [
  {
    label: "Documentation",
    href: "/documentation/",
    below: ["/tutorials/", "/how-to/", "/reference/", "/explanation/"],
  },
  { label: "Packages", href: "/packages/", below: [] },
  { label: "Try Xila", href: DEMONSTRATION_PAGE, below: [BOARD_FLASHER_PAGE] },
];

export const DIRECTORY = [
  {
    name: "Run Xila",
    links: [
      { label: "Get started", href: "/documentation/" },
      { label: "Browser demonstration", href: DEMONSTRATION_PAGE },
      { label: "Board flasher", href: BOARD_FLASHER_PAGE },
      { label: "Packages", href: "/packages/" },
      { label: "Supported hardware", href: "/reference/supported-hardware/" },
      { label: "Firmware size", href: "/reference/firmware-size/" },
      { label: "Compare", href: "/compare/" },
    ],
  },
  {
    name: "Develop",
    links: [
      { label: "Tutorials", href: "/tutorials/" },
      { label: "How-to guides", href: "/how-to/" },
      { label: "Reference", href: "/reference/" },
      { label: "Explanation", href: "/explanation/" },
      { label: "Debugging reference", href: "/reference/debugging/" },
      { label: "Debug on a computer", href: "/how-to/debug-native/" },
    ],
  },
  {
    name: "Contribute",
    links: [
      { label: "Contribute to Core", href: "/how-to/contribute-core/" },
      { label: "Publish a package", href: "/how-to/publish-package/" },
      { label: "Source on GitHub", href: GITHUB },
      { label: "Matrix", href: MATRIX },
    ],
  },
  {
    name: "Project",
    links: [
      { label: "About Xila", href: "/about/" },
      { label: "Security", href: "/explanation/security/" },
      { label: "Contact", href: `mailto:${CONTACT}` },
    ],
  },
];
