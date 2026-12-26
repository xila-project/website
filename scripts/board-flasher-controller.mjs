// The decisions of the board flasher, without the page: which actions are
// allowed, when Install needs a confirmation, and which board a pending
// bootloader step belongs to. src/components/FlasherDevice.astro binds it to
// the page. tests/board-flasher-controller.test.mjs drives it with a mocked
// serial port.
//
// The page passes:
// - `data`: the manifest URLs (`boards`) and the USB devices (`devices`) of
//   each board with staged files;
// - `serial`: `navigator.serial`, or undefined without Web Serial;
// - `load`: a function that imports nanoflash, so nothing loads before the
//   first action;
// - `render`: called with a snapshot of the state after each change;
// - `log`: called with each line of the log and its kind;
// - `settled`: called when an action ends.

import { findBoard } from "./board-targets.mjs";
import {
  chipName,
  describeMismatch,
  describePort,
  describeProgress,
  formatSize,
  hintForError,
  summarizeReport,
  UNSUPPORTED_MESSAGE,
} from "./board-flasher.mjs";

const nameOf = (board) => findBoard(board)?.name ?? board;

/** The USB filters of the port chooser for a board, from its manifests. */
export function filtersOf(data, board) {
  return (data.devices[board] ?? []).map((key) => {
    const [vendor, product] = key.split(":");
    return {
      usbVendorId: parseInt(vendor, 16),
      usbProductId: parseInt(product, 16),
    };
  });
}

export function createFlasherController({
  data,
  serial,
  load,
  render,
  log,
  settled = () => {},
  selected,
}) {
  const supported = serial !== undefined;
  // The manifests read so far, by URL.
  const prepared = new Map();
  const state = {
    selected,
    phase: supported ? "idle" : "unsupported",
    status: supported ? "Not connected" : "Web Serial not available",
    port: undefined,
    // The text of the port and of the chip, once the page has found them.
    portText: undefined,
    chip: undefined,
    progress: null,
    description: undefined,
    busy: false,
    // { board, variant } of an action that waits for the bootloader port.
    pending: undefined,
    // { board } of an Install that waits for the confirmation.
    confirm: undefined,
  };

  function snapshot() {
    const files = Boolean(data.boards[state.selected]);
    const mismatch = state.description?.mismatch;
    const pending = state.pending?.board === state.selected;
    return {
      phase: state.phase,
      status: state.status,
      port: state.portText,
      chip: state.chip,
      progress: state.progress,
      selected: state.selected,
      matchedChips: [
        ...new Set(
          (state.description?.boards ?? []).map(
            (board) => findBoard(board)?.chip,
          ),
        ),
      ],
      warning: mismatch && {
        text: describeMismatch(mismatch, state.selected),
        board: mismatch.board,
      },
      confirm: state.confirm && {
        text: `Install on the ${nameOf(state.confirm.board)} permanently deletes the user accounts, configurations, applications and files of the board.`,
      },
      targetsEnabled: !state.busy,
      connectEnabled: supported && !state.busy && files,
      actionsEnabled:
        supported && !state.busy && files && !mismatch && !state.confirm,
      bootloader:
        pending && !state.busy
          ? { enabled: files && !mismatch && !state.confirm }
          : undefined,
    };
  }
  const update = () => render(snapshot());
  const setPhase = (phase, status) => {
    state.phase = phase;
    state.status = status;
  };

  function describe() {
    state.description = state.port
      ? describePort(data.devices, state.selected, state.port.getInfo())
      : undefined;
    if (state.description)
      state.portText = state.description.identity
        ? `USB ${state.description.identity}`
        : "Serial port without a USB identity";
  }

  // A confirmation is for one board on one port. A change of the port or of
  // the target closes it, so "Erase and install" cannot run on a port that
  // the visitor did not see when the confirmation opened.
  function closeConfirm(reason) {
    if (!state.confirm) return;
    state.confirm = undefined;
    log(`Install cancelled: ${reason}.`);
  }

  function forget(text) {
    state.port = undefined;
    state.description = undefined;
    state.portText = text;
  }

  function connected(port) {
    closeConfirm("another port is connected");
    state.port = port;
    state.chip = undefined;
    setPhase("connected", "Connected");
    describe();
    log(`Connected to ${state.portText}.`);
  }

  function fail(error) {
    setPhase("error", "Error");
    log(error?.message ?? String(error), "error");
    const hint = hintForError(error);
    if (hint) log(hint, "hint");
  }

  // Opens the port chooser. Call it before any other await of a click
  // handler: the browser shows the chooser only during a user action.
  async function requestPort(filters) {
    try {
      return await serial.requestPort(filters.length > 0 ? { filters } : {});
    } catch (error) {
      if (error?.name === "NotFoundError") {
        log("No port selected.");
        return undefined;
      }
      throw Object.assign(new Error(error?.message ?? String(error)), {
        kind: "port-request-refused",
      });
    }
  }

  async function run(board, variant, port) {
    // An action runs only on the selected board, with its own files.
    if (board !== state.selected || !data.boards[board]) {
      log(
        `${variant === "install" ? "Install" : "Update firmware"} on the ${nameOf(board)} is cancelled: another target is selected.`,
      );
      return update();
    }
    state.busy = true;
    state.pending = undefined;
    state.chip = undefined;
    state.progress = 0;
    setPhase("flashing", "Connecting");
    log(
      `${variant === "install" ? "Install" : "Update firmware"} on the ${nameOf(board)}.`,
    );
    update();
    let stage;
    try {
      const url = data.boards[board][variant];
      let manifest = prepared.get(url);
      if (!manifest) {
        const { prepare } = await load();
        manifest = await prepare(url);
        prepared.set(url, manifest);
      }
      const report = await manifest.flash({
        port,
        onProgress: (event) => {
          const { label, percent } = describeProgress(event);
          state.progress = percent ?? state.progress;
          if (event.stage !== stage) {
            // The status line names the stage only, so a screen reader
            // does not announce each percentage.
            state.status = label.replace(/ \d+%$/, "");
            log(`${state.status}.`);
            stage = event.stage;
          }
          update();
        },
        onMessage: (text) => log(text),
      });
      for (const line of summarizeReport(report)) log(line, "done");
      const size = formatSize(report.chip?.flashSize);
      state.chip = `${chipName(report.chip?.chip)}${size ? `, ${size} flash` : ""}`;
      state.progress = 100;
      setPhase("done", "Done");
      // The board restarts after the flash, so the port is gone. When the
      // reset fails, the port stays in the bootloader: select it again too.
      const restarted = !report.warnings?.some(
        (warning) => warning.kind === "reset-failed",
      );
      forget(
        `${restarted ? "Restarted" : "Not restarted"}. Connect it again for another action.`,
      );
    } catch (error) {
      state.progress = null;
      if (error?.kind === "no-port-chosen") {
        setPhase("idle", "Not connected");
        forget();
      } else if (error?.kind === "not-granted") {
        // The board restarted in its bootloader as another USB device. The
        // browser needs a new user action to grant that port. The step
        // belongs to this board and this action only.
        state.pending = { board, variant };
        forget();
        setPhase("bootloader", "Waiting for the bootloader port");
        log(error.message);
      } else {
        fail(error);
        forget();
      }
    } finally {
      state.busy = false;
      update();
      settled();
    }
  }

  // Runs an action on the held port, or on a port that the visitor selects
  // now. A port of another target stops before the action.
  async function start(variant) {
    const board = state.selected;
    let port = state.port;
    if (!port) {
      try {
        port = await requestPort(filtersOf(data, board));
      } catch (error) {
        fail(error);
        update();
        return;
      }
      if (!port) return update();
      connected(port);
    }
    if (state.description?.mismatch) return update();
    await run(board, variant, port);
  }

  if (!supported) log(UNSUPPORTED_MESSAGE, "error");

  return {
    snapshot,

    /** Selects a target. A pending bootloader step of another board ends. */
    select(board) {
      if (state.busy || !findBoard(board)) return false;
      if (board !== state.selected) closeConfirm("another target is selected");
      state.selected = board;
      if (state.pending && state.pending.board !== board) {
        log(
          `The bootloader step of the ${nameOf(state.pending.board)} is cancelled: another target is selected.`,
        );
        state.pending = undefined;
        // A port that the visitor connected after the step stays connected.
        if (state.port) setPhase("connected", "Connected");
        else setPhase("idle", "Not connected");
      }
      describe();
      update();
      return true;
    },

    /** Connects a port. It starts no action. */
    async connect() {
      if (!snapshot().connectEnabled) return;
      try {
        const port = await requestPort(filtersOf(data, state.selected));
        if (port && !state.busy) connected(port);
      } catch (error) {
        fail(error);
      }
      update();
    },

    /** Install asks for a confirmation first. Update starts at once. */
    async act(variant) {
      if (!snapshot().actionsEnabled || !data.boards[state.selected]?.[variant])
        return;
      if (variant === "install") {
        state.confirm = { board: state.selected };
        update();
        return;
      }
      await start(variant);
    },

    async confirmInstall() {
      if (state.busy || state.confirm?.board !== state.selected) return;
      state.confirm = undefined;
      // Render before the chooser opens, so that the confirmation is gone.
      // The render is synchronous: the chooser still opens during the click.
      update();
      await start("install");
    },

    cancel() {
      if (!state.confirm) return;
      state.confirm = undefined;
      log("Install cancelled.");
      update();
    },

    /** Selects the bootloader port and runs the pending action again. */
    async bootloader() {
      const pending = state.pending;
      if (!pending || !snapshot().bootloader?.enabled) return;
      const manifest = prepared.get(
        data.boards[pending.board][pending.variant],
      );
      if (!manifest) return;
      let port;
      try {
        port = await requestPort(manifest.bootloaderFilters ?? []);
      } catch (error) {
        fail(error);
        update();
        return;
      }
      if (!port) return update();
      await run(pending.board, pending.variant, port);
    },

    /** The serial `disconnect` event of a port. */
    disconnected(port) {
      if (port !== state.port || state.busy) return;
      closeConfirm("the port is disconnected");
      forget();
      setPhase("idle", "Not connected");
      log("The board was disconnected.");
      update();
    },
  };
}
