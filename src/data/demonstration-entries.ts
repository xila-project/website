/*
 * The entries of the "Demonstration" header menu: the two ways to try Xila.
 * The paths must match the links kept in `navLinks` (astro.config.mjs) for
 * the mobile menu. The mobile link has no fragment, because the theme breaks
 * it (record 0018).
 */
import { DEMONSTRATION_PAGE } from "./demonstration-locales";

/**
 * The section "Flash from the browser" of the page "Install Xila on a board".
 * The flasher writes a release to a board over Web Serial.
 */
export const BOARD_FLASHER_PAGE =
  "/how-to/install-on-a-board/#flash-from-the-browser";

export interface DemonstrationEntry {
  label: string;
  description: string;
  href: string;
}

export const DEMONSTRATION_ENTRIES: DemonstrationEntry[] = [
  {
    label: "In the browser",
    description: "Run Xila in this tab. No board and no installation.",
    href: DEMONSTRATION_PAGE,
  },
  {
    label: "On a board",
    description: "Flash a supported board from the browser. No build.",
    href: BOARD_FLASHER_PAGE,
  },
];
