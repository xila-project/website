/*
 * The sequences of the map of the system (decision record 0056).
 * The texts must stay true for the main branches, as in src/data/architecture.json.
 */
import type { BlockId } from "./system-layout";

export interface Step {
  block: BlockId;
  /** The block that sends the signal. A step without one stays on its block. */
  from?: BlockId;
  /** The data that the signal carries. */
  signal?: string;
  /** The caption. A step without one keeps the caption of the step before. */
  text?: string;
  /** The parts that start in this step. */
  starts?: BlockId[];
  /** The states that the figure shows until the end of the sequence. */
  sets?: "high" | "shown" | "updated" | "denied";
}
export interface Act {
  label: string;
  title: string;
  steps: Step[];
  note?: { text: string; href: string };
}

export const ACTS: Act[] = [
  {
    label: "Boot",
    title: "The board starts",
    steps: [
      {
        block: "processor",
        starts: ["flash"],
        text: "Power on. The bootloader gives control to the firmware.",
      },
      {
        block: "memory",
        from: "processor",
        signal: "entry point",
        text: "The firmware prepares the chip and the heap.",
      },
      {
        block: "tasks",
        from: "memory",
        signal: "first task",
        starts: ["time", "log", "users"],
        text: "The task manager starts. The time, the log and the users follow.",
      },
      {
        block: "storage",
        from: "flash",
        signal: "blocks",
        text: "LittleFS becomes the root file system.",
      },
      { block: "little", from: "storage", signal: "blocks" },
      { block: "files", from: "little", signal: "mount /" },
      {
        block: "gpio",
        from: "files",
        signal: "/devices",
        starts: [
          "pwm",
          "adc",
          "dac",
          "uart",
          "i2c",
          "spi",
          "can",
          "wire",
          "card",
          "usb",
          "clock",
          "watchdog",
          "power",
          "pin",
        ],
        text: "The drivers add their device files. A board includes only the drivers that it needs.",
      },
      {
        block: "accounts",
        from: "files",
        signal: "/system/accounts",
        starts: [
          "graphics",
          "touch",
          "display",
          "panel",
          "network",
          "wifi",
          "radio",
          "audio",
          "speaker",
          "executables",
          "http",
          "zones",
          "firmware",
          "services",
          "lifecycle",
          "signatures",
          "crash",
          "neural",
          "bluetooth",
        ],
        text: "Accounts, graphics and network come next. Optional parts are Cargo features.",
      },
      {
        block: "guest",
        from: "executables",
        signal: "startup.json",
        starts: [
          "engine",
          "wasi",
          "calls",
          "interface",
          "loader",
          "home",
          "dashboard",
          "program",
          "shells",
          "settings",
          "manager",
          "installer",
        ],
        text: "The panel opens your application, or the login screen.",
      },
    ],
  },
  {
    label: "Tap",
    title: "One tap switches an output pin",
    steps: [
      { block: "panel", text: "A finger touches a switch." },
      { block: "touch", from: "panel", signal: "press" },
      {
        block: "graphics",
        from: "touch",
        signal: "x, y",
        text: "The graphics subsystem finds the switch below the finger.",
      },
      { block: "calls", from: "graphics", signal: "clicked" },
      {
        block: "guest",
        from: "calls",
        signal: "event",
        text: "The application runs in its own memory. It cannot touch the hardware.",
      },
      {
        block: "wasi",
        from: "guest",
        signal: "fd_write",
        text: "It asks. The host checks each address and each right.",
      },
      {
        block: "files",
        from: "wasi",
        signal: "descriptor",
        text: "Each pin is a file. The file system finds its driver.",
      },
      { block: "gpio", from: "files", signal: "byte 1" },
      {
        block: "pin",
        from: "gpio",
        signal: "set_high()",
        sets: "high",
        text: "The pin goes high.",
      },
      {
        block: "calls",
        from: "guest",
        signal: "new text",
        text: "The application changes its window.",
      },
      { block: "graphics", from: "calls", signal: "new text" },
      { block: "display", from: "graphics", signal: "pixels" },
      { block: "panel", from: "display", signal: "pixels", sets: "shown" },
      { block: "panel", text: "The panel shows the new state." },
    ],
  },
  {
    label: "Connect",
    title: "An application reads a state from a server",
    steps: [
      {
        block: "home",
        text: "Home Assistant asks your server for the state of a lamp.",
      },
      { block: "wasi", from: "home", signal: "fd_write" },
      {
        block: "files",
        from: "wasi",
        signal: "request",
        text: "The network client is a device file too.",
      },
      {
        block: "network",
        from: "files",
        signal: "request",
        text: "The network subsystem opens the connection.",
      },
      { block: "wifi", from: "network", signal: "packets" },
      { block: "radio", from: "wifi", signal: "packets" },
      {
        block: "wifi",
        from: "radio",
        signal: "reply",
        text: "The reply comes back on the same path.",
      },
      { block: "network", from: "wifi", signal: "reply" },
      { block: "files", from: "network", signal: "reply" },
      { block: "wasi", from: "files", signal: "reply" },
      { block: "home", from: "wasi", signal: "reply" },
      { block: "home", text: "Home Assistant has the state of the lamp." },
    ],
  },
  {
    label: "Refuse",
    title: "An application asks for an account record",
    steps: [
      {
        block: "guest",
        text: "An application tries to read the account records.",
      },
      { block: "wasi", from: "guest", signal: "path_open" },
      {
        block: "files",
        from: "wasi",
        signal: "path",
        text: "The file system compares its user with the permissions of the file.",
      },
      {
        block: "files",
        sets: "denied",
        text: "Only the root user can read this file. Refused.",
      },
      { block: "wasi", from: "files", signal: "EACCES" },
      {
        block: "guest",
        from: "wasi",
        signal: "EACCES",
        text: "The application gets an error and no data.",
      },
      { block: "guest", text: "It continues to run." },
    ],
  },
  {
    label: "Native",
    title: "A C program runs without an engine",
    note: {
      text: "Developer builds",
      href: "/how-to/install-on-a-board/#build-options",
    },
    steps: [
      { block: "shells", text: "You start a C program from the shell." },
      {
        block: "executables",
        from: "shells",
        signal: "path",
        text: "The first bytes of the file show its format: WebAssembly or native.",
      },
      {
        block: "loader",
        from: "executables",
        signal: "ELF file",
        text: "The loader checks the instruction set and the Xila version, then copies the program to memory.",
      },
      {
        block: "program",
        from: "loader",
        signal: "main()",
        text: "The processor runs the program directly. Native code is trusted: it has no sandbox.",
      },
      {
        block: "interface",
        from: "program",
        signal: "read()",
        text: "Its system calls go through one table. In a developer build, a new program needs no new firmware.",
      },
      { block: "files", from: "interface", signal: "read" },
      {
        block: "tasks",
        from: "files",
        signal: "wait",
        text: "The program waits for its data. The other tasks continue to run.",
      },
      { block: "files", from: "tasks", signal: "wake" },
      { block: "interface", from: "files", signal: "bytes" },
      {
        block: "program",
        from: "interface",
        signal: "bytes",
        text: "The program has its data.",
      },
      {
        block: "program",
        text: "It uses the same files and drivers as every application.",
      },
    ],
  },
  {
    label: "Update",
    title: "A new version replaces the application",
    note: {
      text: "Board test pending",
      href: "/reference/supported-hardware/#hardware-test-record",
    },
    steps: [
      {
        block: "installer",
        text: "The installer asks the registry for version 1.1 of your application.",
      },
      { block: "files", from: "installer", signal: "https_client" },
      { block: "network", from: "files", signal: "archive URL" },
      { block: "files", from: "network", signal: "archive" },
      { block: "installer", from: "files", signal: "archive" },
      {
        block: "signatures",
        from: "installer",
        signal: "manifest",
        text: "It checks the registry, the package signature and each file hash. One wrong byte stops it.",
      },
      { block: "files", from: "signatures", signal: "verified files" },
      { block: "little", from: "files", signal: "bundle" },
      { block: "storage", from: "little", signal: "blocks" },
      { block: "flash", from: "storage", signal: "blocks" },
      {
        block: "engine",
        from: "files",
        signal: "SHA-256",
        text: "The runtime checks the hash again at each launch.",
      },
      {
        block: "guest",
        from: "engine",
        signal: "start",
        sets: "updated",
        text: "The application is new.",
      },
      { block: "guest", text: "The firmware image did not change." },
    ],
  },
];

export function caption(act: Act, step: number) {
  return act.steps.slice(0, step + 1).findLast(({ text }) => text)?.text ?? "";
}
