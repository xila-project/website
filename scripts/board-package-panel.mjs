// The panel of the package catalog that installs a package on a board over
// Web Serial. The page stores no password: it clears the field after use.

import { BoardConsole } from "./board-console.mjs";
import {
  downloadArchive,
  installPackage,
  removePackage,
} from "./board-packages.mjs";

let port = null;
let busy = false;

async function openTransport() {
  port ??= await navigator.serial.requestPort();
  try {
    await port.open({ baudRate: 115200 });
  } catch (error) {
    port = null;
    throw error;
  }
  // Keep the reset and boot lines of an Espressif board released.
  await port.setSignals({ dataTerminalReady: false, requestToSend: false });
  const reader = port.readable.getReader();
  const writer = port.writable.getWriter();
  return {
    read: async () => {
      const { value, done } = await reader.read();
      return done ? undefined : value;
    },
    write: (bytes) => writer.write(bytes),
    close: async () => {
      await reader.cancel();
      reader.releaseLock();
      writer.releaseLock();
      await port.close();
    },
  };
}

// Log in, start the transfer, run `operation` and leave the board as before.
async function withBoard({ userName, password, onOutput }, operation) {
  const transport = await openTransport();
  const board = new BoardConsole(transport, { onOutput });
  let enabledHere = false;
  try {
    await board.logIn(userName, password);
    try {
      await board.startTransfer(password);
    } catch (error) {
      if (
        error.code !== "disabled" ||
        !window.confirm(
          "File transfer is disabled on this board. Enable it for this operation?",
        )
      ) {
        throw error;
      }
      await board.enableTransfer(password, true);
      enabledHere = true;
      await board.startTransfer(password);
    }
    const result = await operation(board);
    await board.endTransfer();
    if (enabledHere) await board.enableTransfer(password, false);
    await board.logOut();
    return result;
  } catch (error) {
    await board.abort({ logOut: false }).catch(() => {});
    if (enabledHere) {
      // The page enabled the transfer, so it disables it again.
      try {
        await board.enableTransfer(password, false);
      } catch {
        // The message of a `DOMException` is read only, so build a new error.
        error = new Error(
          `${error.message} File transfer stays enabled on this board. Run \`sudo transfer disable\` in its shell to disable it.`,
          { cause: error },
        );
      }
    }
    await board.logOut().catch(() => {});
    throw error;
  } finally {
    await transport.close().catch(() => {});
  }
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function input(labelText, type, autocomplete) {
  const label = element("label", "board-field", labelText);
  const field = element("input");
  field.type = type;
  field.autocomplete = autocomplete;
  field.spellcheck = false;
  field.required = true;
  label.append(field);
  return { label, field };
}

// `package install ARCHIVE` checks the archive against its signed registry
// entry over verified HTTPS (Applications executables/package/README.md).
// No published board image includes the verified HTTPS client yet: a board
// build includes it only when a trust store publisher key is set
// (platforms#186). Set this to true when a pinned development release
// includes it: until then the panel shows the route as coming soon, without
// a form.
export const CONNECTED_INSTALL_READY = false;

/**
 * Make the panel for one version of one package, or return undefined when
 * the browser has no Web Serial: the page then offers the install command
 * only.
 */
export function createBoardPanel(entry, serial = navigator.serial) {
  if (!serial) return undefined;
  const section = element("section", "detail-panel board-panel");
  const heading = element("h3", "", "Install on a connected board");
  heading.id = `board-panel-${entry.name}-${entry.version}`.replace(
    /[^\w-]/g,
    "-",
  );
  section.setAttribute("aria-labelledby", heading.id);
  section.append(heading);
  if (!CONNECTED_INSTALL_READY) {
    heading.append(" ", element("span", "package-badge", "Coming soon"));
    section.append(
      element(
        "p",
        "detail-note",
        "Install, update and remove this package over USB from this page.",
      ),
    );
    return section;
  }
  section.append(
    element(
      "p",
      "detail-note",
      "Connect the board with USB and close other serial terminals. The board needs a network connection to check the archive against the registry. Use a development image with the transfer service and package installer.",
    ),
  );

  const form = element("form", "board-form");
  const user = input("User name", "text", "off");
  const password = input("Password", "password", "off");
  const install = element(
    "button",
    "catalog-button-primary",
    `Install or update to ${entry.version}`,
  );
  install.type = "submit";
  install.value = "install";
  const remove = element("button", "catalog-button-secondary", "Remove");
  remove.type = "submit";
  remove.value = "remove";
  form.append(user.label, password.label, install, remove);

  const status = element("p", "detail-note");
  status.setAttribute("role", "status");
  const progress = element("progress");
  progress.hidden = true;
  const log = element("pre", "board-log");
  log.hidden = true;
  section.append(form, progress, status, log);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (busy) return;
    busy = true;
    install.disabled = remove.disabled = true;
    log.textContent = "";
    log.hidden = true;
    const credentials = {
      userName: user.field.value,
      password: password.field.value,
      onOutput: (line) => {
        log.textContent += `${line}\n`;
        log.hidden = false;
      },
    };
    password.field.value = "";
    try {
      let operation = (board) => removePackage(board, entry.name);
      if (event.submitter?.value !== "remove") {
        // Ask for the port first: the browser needs the click for it.
        port ??= await navigator.serial.requestPort();
        status.textContent = "Downloading the archive.";
        const archive = await downloadArchive(entry);
        operation = (board) =>
          installPackage(board, entry, archive, (sent, total) => {
            progress.hidden = false;
            progress.max = total;
            progress.value = sent;
            status.textContent = "Sending the archive to the board.";
          });
      }
      port ??= await navigator.serial.requestPort();
      status.textContent = "Connecting to the board.";
      status.textContent = await withBoard(credentials, operation);
    } catch (error) {
      status.textContent = error.message;
    } finally {
      progress.hidden = true;
      install.disabled = remove.disabled = false;
      busy = false;
    }
  });
  return section;
}
