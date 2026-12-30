export const CONTACT = "contact@xila.dev";

/**
 * A mail with the facts that an answer needs (explanation/integration-work).
 * A form would need a server, and the site has none.
 */
export const EVALUATION_MAIL = `mailto:${CONTACT}?subject=${encodeURIComponent(
  "Evaluation of Xila",
)}&body=${encodeURIComponent(
  [
    "What the device does, and what its screen must show, if it has one:",
    "The buses and protocols that it uses:",
    "The number of devices, and how you update them today:",
    "The board, if you have chosen one (chip, flash memory, PSRAM type, panel controller, touch controller):",
  ].join("\r\n\r\n"),
)}`;
