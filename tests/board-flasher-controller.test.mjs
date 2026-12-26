import assert from "node:assert/strict";
import test from "node:test";

import {
  createFlasherController,
  filtersOf,
} from "../scripts/board-flasher-controller.mjs";

const DATA = {
  boards: {
    "nano-33-ble": {
      install: "/boards/nano-33-ble-install.json",
      update: "/boards/nano-33-ble-update.json",
    },
    "wt32-sc01": {
      install: "/boards/wt32-sc01-install.json",
      update: "/boards/wt32-sc01-update.json",
    },
    "wt32-sc01-plus": {
      install: "/boards/wt32-sc01-plus-install.json",
      update: "/boards/wt32-sc01-plus-update.json",
    },
  },
  devices: {
    "nano-33-ble": ["2341:805a", "2341:005a"],
    "wt32-sc01": [],
    "wt32-sc01-plus": ["303a:1001"],
  },
};

/** A serial port with a USB identity. */
const portOf = (vendor, product) => ({
  getInfo: () => ({ usbVendorId: vendor, usbProductId: product }),
});
const NANO = portOf(0x2341, 0x805a);
const NANO_BOOTLOADER = portOf(0x2341, 0x5a);
const BRIDGE = portOf(0x10c4, 0xea60);

/**
 * A flasher with a mocked Web Serial object and a mocked nanoflash. `ports`
 * are the ports that the chooser returns, in order. A function in `ports`
 * runs while the chooser is open and returns the port. `results` are the
 * results of the flashes, in order: an error object is thrown.
 * `calls.chooserViews` holds the rendered state when each chooser opens.
 */
function setup({ ports = [], results = [], selected = "wt32-sc01" } = {}) {
  const calls = { requestPort: [], flash: [], prepare: [], chooserViews: [] };
  const lines = [];
  let view;
  const serial = {
    async requestPort(options) {
      calls.requestPort.push(options);
      calls.chooserViews.push(view);
      let port = ports.shift();
      if (typeof port === "function") port = port();
      if (!port)
        throw Object.assign(new Error("No port selected"), {
          name: "NotFoundError",
        });
      return port;
    },
  };
  const load = async () => ({
    async prepare(url) {
      calls.prepare.push(url);
      return {
        bootloaderFilters: [{ usbVendorId: 0x2341, usbProductId: 0x5a }],
        async flash({ port, onProgress }) {
          calls.flash.push({ url, port });
          onProgress({ stage: "writing", done: 1, total: 2 });
          const result = results.shift() ?? {
            board: "board",
            verified: true,
            warnings: [],
            chip: { chip: "esp32", flashSize: 4 * 1024 * 1024 },
          };
          if (result instanceof Error) throw result;
          return result;
        },
      };
    },
  });
  const controller = createFlasherController({
    data: DATA,
    serial,
    load,
    render: (snapshot) => (view = snapshot),
    log: (text, kind) => lines.push({ text, kind }),
    selected,
  });
  return {
    controller,
    calls,
    lines,
    view: () => view ?? controller.snapshot(),
  };
}

const notGranted = () =>
  Object.assign(new Error("Select the board in bootloader mode."), {
    kind: "not-granted",
  });

test("Connect a board only connects", async () => {
  const { controller, calls, view } = setup({ ports: [BRIDGE] });
  // The page shows no port and no chip before it finds them.
  assert.equal(view().port, undefined);
  assert.equal(view().chip, undefined);
  await controller.connect();
  assert.equal(view().chip, undefined);
  assert.equal(calls.requestPort.length, 1);
  assert.equal(calls.prepare.length, 0);
  assert.equal(calls.flash.length, 0);
  assert.equal(view().phase, "connected");
  assert.equal(view().port, "USB 10c4:ea60");
  assert.equal(view().actionsEnabled, true);
});

test("Install on a connected board needs a confirmation", async () => {
  const { controller, calls, view } = setup({ ports: [BRIDGE] });
  await controller.connect();
  await controller.act("install");
  assert.equal(calls.flash.length, 0, "Install does not start on one click");
  assert.match(view().confirm.text, /WT32-SC01 permanently deletes/);
  assert.equal(view().actionsEnabled, false);
  controller.cancel();
  assert.equal(view().confirm, undefined);
  assert.equal(calls.flash.length, 0);

  await controller.act("install");
  await controller.confirmInstall();
  assert.deepEqual(calls.flash, [
    { url: "/boards/wt32-sc01-install.json", port: BRIDGE },
  ]);
  // The held port is used: no second chooser.
  assert.equal(calls.requestPort.length, 1);
  assert.equal(view().phase, "done");
  assert.equal(view().chip, "ESP32, 4 MiB flash");
});

test("Install without a port asks for the port after the confirmation", async () => {
  const { controller, calls } = setup({ ports: [BRIDGE] });
  await controller.act("install");
  assert.equal(calls.requestPort.length, 0);
  await controller.confirmInstall();
  assert.equal(calls.requestPort.length, 1);
  assert.equal(calls.flash[0].url, "/boards/wt32-sc01-install.json");
});

test("Update starts on its own click", async () => {
  const { controller, calls } = setup({ ports: [BRIDGE] });
  await controller.act("update");
  assert.deepEqual(calls.flash, [
    { url: "/boards/wt32-sc01-update.json", port: BRIDGE },
  ]);
});

test("a confirmation belongs to the target that asked for it", async () => {
  const { controller, calls, view } = setup({ ports: [BRIDGE] });
  await controller.act("install");
  controller.select("wt32-sc01-plus");
  assert.equal(view().confirm, undefined);
  await controller.confirmInstall();
  assert.equal(calls.flash.length, 0);
});

test("a new port closes the Install confirmation", async () => {
  const { controller, calls, lines, view } = setup({ ports: [NANO] });
  await controller.act("install");
  assert.ok(view().confirm);
  // "Connect a board" stays enabled during the confirmation.
  await controller.connect();
  assert.equal(view().confirm, undefined);
  assert.ok(view().warning);
  assert.match(
    lines.at(-2).text,
    /Install cancelled: another port is connected/,
  );
  // An old "Erase and install" click does not install the WT32-SC01 files
  // on the Nano port.
  await controller.confirmInstall();
  assert.equal(calls.prepare.length, 0);
  assert.equal(calls.flash.length, 0);
});

test("a disconnect closes the Install confirmation", async () => {
  const { controller, calls, view } = setup({ ports: [BRIDGE] });
  await controller.connect();
  await controller.act("install");
  controller.disconnected(BRIDGE);
  assert.equal(view().confirm, undefined);
  await controller.confirmInstall();
  assert.equal(calls.flash.length, 0);
});

test("the confirmation is gone before the port chooser opens", async () => {
  const { controller, calls } = setup({ ports: [BRIDGE] });
  await controller.act("install");
  await controller.confirmInstall();
  assert.equal(calls.chooserViews[0].confirm, undefined);
});

test("a target change while the chooser is open cancels the action", async () => {
  const flasher = setup({
    ports: [
      () => {
        flasher.controller.select("wt32-sc01-plus");
        return BRIDGE;
      },
    ],
  });
  const { controller, calls, lines, view } = flasher;
  await controller.act("update");
  assert.equal(calls.flash.length, 0);
  assert.match(
    lines.at(-1).text,
    /Update firmware on the WT32-SC01 is cancelled: another target is selected/,
  );
  // The page shows the port that the controller holds.
  assert.equal(view().phase, "connected");
  assert.equal(view().port, "USB 10c4:ea60");
});

test("a port of another target blocks the actions", async () => {
  const { controller, calls, view } = setup({ ports: [NANO] });
  await controller.connect();
  assert.match(view().warning.text, /Arduino Nano 33 BLE/);
  assert.equal(view().warning.board, "nano-33-ble");
  assert.deepEqual(view().matchedChips, ["nrf52840"]);
  assert.equal(view().actionsEnabled, false);
  await controller.act("update");
  assert.equal(calls.flash.length, 0);
  controller.select("nano-33-ble");
  assert.equal(view().warning, undefined);
  assert.equal(view().actionsEnabled, true);
});

test("the shared Espressif USB identity names no board", async () => {
  const jtag = portOf(0x303a, 0x1001);
  const { controller, view } = setup({
    ports: [jtag],
    selected: "esp32-c3-generic",
  });
  // No files for this target: nothing to connect.
  assert.equal(view().connectEnabled, false);
  controller.select("wt32-sc01-plus");
  await controller.connect();
  assert.equal(view().warning, undefined);
  assert.deepEqual(view().matchedChips, []);
  controller.select("wt32-sc01");
  assert.match(view().warning.text, /303a:1001, belongs to boards with an/);
  assert.equal(view().warning.board, undefined);
});

/** A Nano Install that stops at the bootloader step. */
async function nanoAtBootloader(ports = [NANO]) {
  const flasher = setup({
    ports,
    results: [notGranted()],
    selected: "nano-33-ble",
  });
  await flasher.controller.act("install");
  await flasher.controller.confirmInstall();
  assert.equal(flasher.view().phase, "bootloader");
  assert.deepEqual(flasher.view().bootloader, { enabled: true });
  // The application port is gone: the next action asks again.
  assert.equal(flasher.view().port, undefined);
  return flasher;
}

test("the bootloader step runs the pending action on its own board", async () => {
  const { controller, calls, view } = await nanoAtBootloader([
    NANO,
    NANO_BOOTLOADER,
  ]);
  await controller.bootloader();
  assert.deepEqual(calls.requestPort.at(-1), {
    filters: [{ usbVendorId: 0x2341, usbProductId: 0x5a }],
  });
  assert.deepEqual(calls.flash.at(-1), {
    url: "/boards/nano-33-ble-install.json",
    port: NANO_BOOTLOADER,
  });
  assert.equal(view().phase, "done");
  assert.equal(view().bootloader, undefined);
});

test("a target change cancels the bootloader step", async () => {
  const { controller, calls, lines, view } = await nanoAtBootloader([
    NANO,
    NANO_BOOTLOADER,
  ]);
  controller.select("wt32-sc01");
  assert.equal(view().bootloader, undefined);
  assert.equal(view().phase, "idle");
  assert.match(
    lines.at(-1).text,
    /bootloader step of the Arduino Nano 33 BLE is cancelled/,
  );
  await controller.bootloader();
  // No chooser, and above all no Install on the WT32-SC01.
  assert.equal(calls.requestPort.length, 1);
  assert.equal(calls.flash.length, 1);
  // Going back does not bring the step back.
  controller.select("nano-33-ble");
  assert.equal(view().bootloader, undefined);
});

test("a target change after the bootloader step keeps a connected port", async () => {
  const { controller, view } = await nanoAtBootloader([NANO, NANO]);
  await controller.connect();
  controller.select("wt32-sc01");
  assert.equal(view().bootloader, undefined);
  assert.equal(view().phase, "connected");
  assert.equal(view().status, "Connected");
  assert.equal(view().port, "USB 2341:805a");
});

test("a chip mismatch disables the bootloader step", async () => {
  const plus = portOf(0x303a, 0x1001);
  const { controller, calls, view } = await nanoAtBootloader([
    NANO,
    plus,
    NANO_BOOTLOADER,
  ]);
  await controller.connect();
  assert.ok(view().warning);
  assert.deepEqual(view().bootloader, { enabled: false });
  await controller.bootloader();
  assert.equal(calls.requestPort.length, 2);
  assert.equal(calls.flash.length, 1);
});

test("a target without files has no action and no bootloader step", async () => {
  const { controller, calls, view } = await nanoAtBootloader();
  controller.select("raspberry-pi-pico-2-w");
  const snapshot = view();
  assert.equal(snapshot.connectEnabled, false);
  assert.equal(snapshot.actionsEnabled, false);
  assert.equal(snapshot.bootloader, undefined);
  await controller.act("install");
  await controller.confirmInstall();
  await controller.bootloader();
  await controller.connect();
  assert.equal(calls.flash.length, 1);
  assert.equal(calls.requestPort.length, 1);
});

test("an error clears the port and logs the next step", async () => {
  const error = Object.assign(new Error("open failed"), { kind: "io" });
  const { controller, lines, view } = setup({
    ports: [BRIDGE],
    results: [error],
  });
  await controller.connect();
  await controller.act("update");
  assert.equal(view().phase, "error");
  assert.equal(view().port, undefined);
  assert.equal(view().targetsEnabled, true);
  assert.deepEqual(
    lines.slice(-2).map((line) => line.kind),
    ["error", "hint"],
  );
});

test("the state follows the port and the progress", async () => {
  const { controller, view, lines } = setup({ ports: [BRIDGE, NANO] });
  await controller.connect();
  await controller.act("update");
  assert.equal(view().chip, "ESP32, 4 MiB flash");
  assert.equal(view().progress, 100);
  // The status line names the stage, without the percentage.
  assert.ok(lines.some((line) => line.text === "Writing."));
  controller.select("nano-33-ble");
  await controller.connect();
  assert.equal(view().chip, undefined);
  // An unplugged board is no longer connected.
  controller.disconnected(BRIDGE);
  assert.equal(view().phase, "connected");
  controller.disconnected(NANO);
  assert.equal(view().phase, "idle");
  assert.equal(view().port, undefined);
});

test("without Web Serial nothing can start", async () => {
  const lines = [];
  const controller = createFlasherController({
    data: DATA,
    serial: undefined,
    load: async () => assert.fail("nanoflash must not load"),
    render: () => {},
    log: (text, kind) => lines.push({ text, kind }),
    selected: "wt32-sc01",
  });
  assert.equal(controller.snapshot().phase, "unsupported");
  assert.equal(controller.snapshot().connectEnabled, false);
  assert.equal(controller.snapshot().actionsEnabled, false);
  assert.equal(lines[0].kind, "error");
});

test("builds the USB filters of the port chooser from the manifests", () => {
  assert.deepEqual(filtersOf(DATA, "nano-33-ble"), [
    { usbVendorId: 0x2341, usbProductId: 0x805a },
    { usbVendorId: 0x2341, usbProductId: 0x5a },
  ]);
  assert.deepEqual(filtersOf(DATA, "wt32-sc01"), []);
});

test("a board that stays in its bootloader is not reported as restarted", async () => {
  const { controller, view } = setup({
    ports: [NANO],
    results: [
      {
        board: "nano-33-ble",
        verified: true,
        warnings: [{ kind: "reset-failed", message: "stayed in bootloader" }],
      },
    ],
    selected: "nano-33-ble",
  });
  await controller.act("update");
  assert.equal(
    view().port,
    "Not restarted. Connect it again for another action.",
  );
});
