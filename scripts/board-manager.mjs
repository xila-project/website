// The frame of the board manager on /board-flasher/ (decision record 0073).

export const BOARD_MANAGER_ORIGIN = "https://board.xila.dev";

// The heights that the page gives to the frame, in CSS pixels. A frame that
// is not high enough scrolls itself.
export const FRAME_HEIGHT = { minimum: 640, maximum: 20_000 };

/** The board of a fragment of the page, such as `#wt32-sc01-plus`. */
export function boardOfFragment(fragment, boards) {
  const name = fragment.replace(/^#/, "");
  return boards.includes(name) ? name : undefined;
}

/** The address of the board manager, on one board if `board` names one. */
export function managerAddress(board) {
  return `${BOARD_MANAGER_ORIGIN}/#firmware${board ? `/${board}` : ""}`;
}

// A message counts only with the origin of the board manager and the window
// of the frame as its source.
function fromBoardManager({ origin, source }, frameWindow) {
  return (
    origin === BOARD_MANAGER_ORIGIN &&
    Boolean(frameWindow) &&
    source === frameWindow
  );
}

/**
 * The height for the frame from a message event, or `undefined` if the event
 * is not a height message of the board manager in this frame.
 */
export function heightOfMessage(event, frameWindow) {
  if (!fromBoardManager(event, frameWindow)) return undefined;
  const { data } = event;
  if (data?.type !== "xila-board-manager-height") return undefined;
  if (!Number.isInteger(data.height)) return undefined;
  const { minimum, maximum } = FRAME_HEIGHT;
  return Math.min(Math.max(data.height, minimum), maximum);
}

/**
 * The data of the analytics event `Installation` from a message event, or
 * `undefined` if the event is not the result of an installation or an update
 * of one of `boards`. It holds only listed values and no other field.
 */
export function installationOfMessage(event, frameWindow, boards) {
  if (!fromBoardManager(event, frameWindow)) return undefined;
  if (event.data?.type !== "xila-board-manager-result") return undefined;
  const { action, board, result } = event.data;
  if (!["install", "update"].includes(action)) return undefined;
  if (!boards.includes(board)) return undefined;
  if (!["success", "failure", "cancelled"].includes(result)) return undefined;
  return { action, board, result };
}

/** The message that gives the theme of the website to the frame. */
export function themeMessage(theme) {
  return {
    type: "xila-board-manager-theme",
    theme: theme === "dark" ? "dark" : "light",
  };
}
