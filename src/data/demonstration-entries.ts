/* The entries of the "Try Xila" menu. */
import { DEMONSTRATION_PAGE } from "./demonstration-locales.ts";

export const BOARD_FLASHER_PAGE = "/board-flasher/";

/*
 * True since 24 December 2026: platforms.xila.dev has the version of
 * xila-project/platforms#709. It opens Dashboard with simulated data for
 * `?start=dashboard`, without a login. The first account of a new disk gets
 * the same data. If a later version loses this start, set this to false. Then
 * no page names it, and the pages say that Dashboard opens empty.
 */
export const PRODUCT_START: boolean = true;

/** The parameter of the demonstration that opens Dashboard as the product screen. */
export const PRODUCT_START_QUERY = "?start=dashboard";

export interface DemonstrationEntry {
  label: string;
  description: string;
  href: string;
}

export const DEMONSTRATION_ENTRIES: DemonstrationEntry[] = [
  {
    label: "In the browser",
    description: "Run Xila without a board or installation.",
    href: DEMONSTRATION_PAGE,
  },
  {
    label: "On a board",
    description: "Flash a supported board from your browser.",
    href: BOARD_FLASHER_PAGE,
  },
];
