/* The two ways to try Xila: in the browser and on a board. */
/* The page of the site that holds the board manager (decision record 0073). */
export const BOARD_MANAGER_PAGE = "/board-flasher/";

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
