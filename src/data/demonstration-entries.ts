/* The entries of the desktop "Demonstration" header menu. */
import { DEMONSTRATION_PAGE } from "./demonstration-locales";

export const BOARD_FLASHER_PAGE = "/board-flasher/";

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
