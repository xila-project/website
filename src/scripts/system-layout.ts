/*
 * The map of the system on the home page (decision record 0056): the blocks,
 * their layers and the routes between them. The positions come from the
 * lines below, so a new block needs no coordinates.
 */
export type BlockId = keyof typeof BLOCKS;

interface Block {
  title: string;
  /** The block of src/data/architecture.json with the same facts. */
  node?: string;
  /** An application that arrives as a package. The other blocks are firmware. */
  package?: true;
  /** What the block does, if the model has no such block. */
  about?: string;
  /** A part that no board has yet. */
  soon?: true;
}

const define = <Id extends string>(blocks: Record<Id, Block>) => blocks;
export const BLOCKS = define({
  guest: { title: "Your application", node: "guest", package: true },
  home: { title: "Home Assistant", node: "guest", package: true },
  dashboard: { title: "Dashboard", node: "guest", package: true },
  program: {
    title: "C program",
    about:
      "A program in C or Rust that runs without an engine. It is linked into the firmware, or loaded from a file in developer builds. Native code is trusted: it has no sandbox.",
  },
  shells: { title: "Shells", node: "shells" },
  settings: { title: "Settings", node: "native-applications" },
  manager: { title: "Files", node: "native-applications" },
  installer: { title: "Package installer", node: "package-installer" },

  engine: { title: "WebAssembly engine", node: "wasm-runtime" },
  wasi: { title: "WASI host", node: "wasi-host" },
  calls: { title: "Graphics calls", node: "graphics-host" },
  interface: {
    title: "Native interface",
    about:
      "A table of C functions for files, time, tasks, network and graphics. The software development kit adds a POSIX layer. A call that waits lets the other tasks run.",
  },
  loader: {
    title: "Native loader",
    about:
      "It checks an ELF file, copies it to memory and starts it. Only developer builds include it.",
  },

  tasks: { title: "Tasks", node: "task" },
  memory: { title: "Memory", node: "memory" },
  executables: { title: "Executables", node: "executable" },
  users: { title: "Users", node: "users" },
  accounts: { title: "Accounts", node: "authentication" },
  time: { title: "Time", node: "time" },
  log: { title: "Log", node: "log" },
  lifecycle: { title: "Lifecycle", node: "lifecycle" },
  graphics: { title: "Graphics", node: "graphics" },
  audio: {
    title: "Audio",
    about: "A queue of sound samples behind a device file, with a volume.",
  },
  http: {
    title: "HTTP",
    about:
      "The writer of requests and the reader of responses. They need no heap memory.",
  },
  zones: {
    title: "Time zones",
    about: "The rules that change the time of the clock to local time.",
  },
  firmware: {
    title: "Firmware update",
    soon: true,
    about:
      "Core can store a new firmware image and ask the platform to check and start it. No board uses it yet.",
  },
  files: { title: "File system", node: "virtual-file-system" },
  little: { title: "LittleFS", node: "little-fs" },
  network: { title: "Network", node: "network" },
  signatures: { title: "Signatures", node: "package-verification" },
  services: {
    title: "Services",
    soon: true,
    about:
      "Core can start programs with the board and start them again after a failure. No board uses it yet.",
  },
  crash: { title: "Crash", node: "crash" },
  neural: {
    title: "Neural network",
    about:
      "Models run behind a device file. A program with access to the file can use them. A Cargo feature adds this library.",
  },
  bluetooth: { title: "Bluetooth", node: "bluetooth", soon: true },

  touch: { title: "Touch" },
  display: { title: "Display" },
  speaker: { title: "Speaker" },
  gpio: { title: "GPIO", node: "peripheral-drivers" },
  pwm: { title: "PWM", node: "peripheral-drivers" },
  adc: { title: "ADC", node: "peripheral-drivers" },
  dac: { title: "DAC", node: "peripheral-drivers" },
  uart: { title: "UART", node: "peripheral-drivers" },
  i2c: { title: "I2C", node: "peripheral-drivers" },
  spi: { title: "SPI", node: "peripheral-drivers" },
  can: { title: "CAN", node: "peripheral-drivers" },
  wire: { title: "1-Wire", node: "peripheral-drivers" },
  storage: { title: "Flash" },
  card: { title: "microSD" },
  wifi: { title: "Wi-Fi" },
  usb: { title: "USB" },
  clock: { title: "Clock" },
  watchdog: { title: "Watchdog" },
  power: { title: "Power" },

  panel: { title: "Touch panel", node: "display" },
  pin: { title: "Output pin", node: "pins" },
  processor: { title: "Processor", node: "processor" },
  flash: { title: "Flash memory", node: "flash" },
  radio: { title: "Radio", node: "radio" },
});

/** The form of a block shows what kind of part it is. */
export type Shape =
  | "window"
  | "engine"
  | "gate"
  | "plate"
  | "cylinder"
  | "pad"
  | "panel"
  | "bulb"
  | "chip"
  | "antenna";

/** A block, with its share of the free width of the line if it is not 1. */
type Item = BlockId | [BlockId, number];
interface Group {
  name: string;
  blocks: Item[];
}
type Line = (Item | Group)[];
interface LayerLines {
  label: string;
  /** The form of the blocks that have no form of their own in SHAPES. */
  shape: Shape;
  wide: Line[];
  phone: Line[];
  height: { wide: number; phone: number };
}

const SCREEN: Group = {
  name: "Front panel",
  blocks: ["touch", "display", "speaker"],
};
const PINS: Group = { name: "Pins", blocks: ["gpio", "pwm", "adc", "dac"] };
const BUSES: Group = {
  name: "Buses",
  blocks: ["uart", "i2c", "spi", "can", "wire"],
};
const STORAGE: Group = { name: "Storage", blocks: ["storage", "card"] };
const LINKS: Group = { name: "Links", blocks: ["wifi", "usb"] };
const BOARD: Group = {
  name: "Board",
  blocks: ["clock", "watchdog", "power"],
};

export const LAYERS: LayerLines[] = [
  {
    label: "Applications",
    shape: "window",
    height: { wide: 66, phone: 30 },
    wide: [
      [
        "guest",
        "home",
        "dashboard",
        "program",
        "shells",
        "settings",
        "manager",
        "installer",
      ],
    ],
    phone: [
      ["guest", "home"],
      ["dashboard", "program", "shells"],
      ["settings", "manager", "installer"],
    ],
  },
  {
    label: "Runtime",
    shape: "gate",
    height: { wide: 46, phone: 30 },
    wide: [["engine", "wasi", "calls", "interface", "loader"]],
    phone: [
      [["engine", 2], "wasi", "calls"],
      ["interface", "loader"],
    ],
  },
  {
    label: "Subsystems",
    shape: "plate",
    height: { wide: 40, phone: 27 },
    wide: [
      [
        "tasks",
        "memory",
        "graphics",
        "files",
        "network",
        "users",
        "services",
        "lifecycle",
        "time",
        "log",
        "crash",
        "bluetooth",
      ],
    ],
    phone: [
      ["tasks", "memory", "users"],
      ["time", "log", "lifecycle"],
      ["services", "crash", "bluetooth"],
      ["graphics", "files", "network"],
    ],
  },
  {
    label: "Libraries",
    shape: "plate",
    height: { wide: 40, phone: 27 },
    wide: [
      [
        "executables",
        "accounts",
        "signatures",
        "little",
        "http",
        "zones",
        "audio",
        "neural",
        "firmware",
      ],
    ],
    phone: [
      ["accounts", "zones", "audio"],
      ["executables", "signatures", "little"],
      ["http", "neural", "firmware"],
    ],
  },
  {
    label: "Drivers",
    shape: "pad",
    height: { wide: 55, phone: 42 },
    wide: [[SCREEN, PINS, BUSES, STORAGE, LINKS, BOARD]],
    phone: [
      [SCREEN, PINS],
      [BUSES, STORAGE],
      [LINKS, BOARD],
    ],
  },
  {
    label: "Hardware",
    shape: "chip",
    height: { wide: 86, phone: 72 },
    wide: [[["panel", 3], "pin", ["processor", 2], ["flash", 1.3], "radio"]],
    phone: [
      [["panel", 1.5], "pin"],
      ["processor", "flash", "radio"],
    ],
  },
];

export const SHAPES: Partial<Record<BlockId, Shape>> = {
  engine: "engine",
  files: "cylinder",
  little: "cylinder",
  panel: "panel",
  pin: "bulb",
  radio: "antenna",
};

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
  shape: Shape;
}
interface Row {
  top: number;
  bottom: number;
  /** The height at which a route turns above the row. */
  turn: number;
  /** The free vertical lanes between the blocks of the row. */
  lanes: number[];
}
export interface Drawing {
  name: "wide" | "phone";
  width: number;
  height: number;
  rows: Row[];
  layers: { label: string; y: number; height: number }[];
  groups: {
    name: string;
    x: number;
    y: number;
    width: number;
    height: number;
    /** The right end of the name, and its base line. */
    end: [x: number, y: number];
  }[];
  blocks: Record<BlockId, Box & { row: number }>;
}

const SIZES = {
  wide: {
    width: 1200,
    side: 120,
    top: 9,
    pad: 9,
    gap: 8,
    between: 14,
    head: 15,
  },
  phone: { width: 360, side: 6, top: 17, pad: 6, gap: 6, between: 7, head: 20 },
};
/** The space around the pads of a group of drivers. `head` is the space for its name. */
const AROUND = 4;

/** The approximate width of a name in Montserrat 500, from measured names. */
export function textWidth(text: string, size: number) {
  const em = (letter: string) =>
    /[ijlI ]/.test(letter)
      ? 0.28
      : /[frt1-]/.test(letter)
        ? 0.4
        : /[wM]/.test(letter)
          ? 0.93
          : /[mW]/.test(letter)
            ? 1.08
            : /[A-Z]/.test(letter)
              ? 0.74
              : /[bdghnpqu]/.test(letter)
                ? 0.69
                : 0.6;
  return [...text].reduce((sum, letter) => sum + em(letter), 0) * size;
}

/** The size of the name of a block. */
export const textSize = (name: Drawing["name"], shape: Shape) =>
  name === "wide" ? (shape === "pad" ? 12 : 13) : shape === "pad" ? 9.5 : 11.5;

/** The radius of the circle of a pad. */
export const radius = (name: Drawing["name"]) => (name === "wide" ? 17 : 13);

/** The width of the icon beside a name, with its space. */
export const ICON = 20;

/** The least width of a block: its name and the parts beside the name. */
export function least(name: Drawing["name"], id: BlockId, shape: Shape) {
  const text = textWidth(BLOCKS[id].title, textSize(name, shape));
  if (shape === "pad") return Math.max(text, 2 * radius(name) + 4);
  if (id === "guest") return text + 78;
  if (shape === "plate" || (shape === "window" && name === "phone"))
    return text + ICON;
  return text + (shape === "gate" ? 20 : shape === "cylinder" ? 8 : 0);
}

export function arrange(name: Drawing["name"]): Drawing {
  const size = SIZES[name];
  const blocks = {} as Drawing["blocks"];
  const layers: Drawing["layers"] = [];
  const groups: Drawing["groups"] = [];
  const rows: Row[] = [];
  let y = 0;
  for (const layer of LAYERS) {
    const start = y;
    y += size.top;
    for (const [number, line] of layer[name].entries()) {
      // The second hardware line of a phone has no pictures.
      const height =
        layer.shape === "chip" && number > 0 ? 32 : layer.height[name];
      const parts = line.map((part) =>
        typeof part === "object" && "name" in part
          ? part
          : { name: "", blocks: [part] },
      );
      const grouped = parts.some((part) => part.name);
      const around = grouped ? AROUND : 0;
      const head = grouped ? size.head : 0;
      const items = parts.map((part) =>
        part.blocks.map((item) => {
          const [id, share] = Array.isArray(item) ? item : [item, 1];
          const shape = SHAPES[id] ?? layer.shape;
          return { id, share, shape, least: least(name, id, shape) };
        }),
      );
      const all = items.flat();
      const free =
        size.width -
        size.side -
        size.pad -
        (parts.length - 1) * size.gap -
        parts.length * 2 * around -
        all.reduce((sum, item) => sum + item.least, 0);
      const shares = all.reduce((sum, item) => sum + item.share, 0);
      const bottom = y + head + height + around;
      let x = size.side;
      const lanes = [x - size.pad / 2];
      for (const [index, part] of parts.entries()) {
        const left = x;
        x += around;
        for (const { id, share, shape, least } of items[index]) {
          const width = least + (free * share) / shares;
          blocks[id] = {
            x,
            y: y + head,
            width,
            height,
            shape,
            row: rows.length,
          };
          x += width;
        }
        x += around;
        if (part.name)
          groups.push({
            name: part.name,
            x: left,
            y,
            width: x - left,
            height: bottom - y,
            end: [x - 10, y + 13],
          });
        x += size.gap;
        lanes.push(x - size.gap / 2);
      }
      lanes[lanes.length - 1] = size.width - size.pad / 2;
      // Between two layers, the space inside the lower layer has its label.
      const turn = number > 0 ? y - size.gap / 2 : start - size.between / 2;
      rows.push({ top: y, bottom, turn, lanes });
      y = bottom + size.gap;
    }
    y += size.pad - size.gap;
    layers.push({ label: layer.label, y: start, height: y - start });
    y += size.between;
  }
  return {
    name,
    width: size.width,
    height: y - size.between,
    rows,
    layers,
    groups,
    blocks,
  };
}

type Point = [x: number, y: number];

/**
 * A route turns only in the space between two rows. It goes through the other
 * rows in a lane between two blocks. Its ends are behind the two blocks,
 * because not every form fills its box.
 */
export function route({ blocks, rows }: Drawing, from: BlockId, to: BlockId) {
  const [a, b] = [blocks[from], blocks[to]];
  const [ax, bx] = [a.x + a.width / 2, b.x + b.width / 2];
  // The name of a pad is below its circle. The route goes behind the name.
  const edge = (box: Box, top: boolean) =>
    box.y + (top || box.shape === "pad" ? 12 : box.height - 10);

  if (a.row === b.row) {
    const { turn } = rows[a.row];
    return path([
      [ax, edge(a, true)],
      [ax, turn],
      [bx, turn],
      [bx, edge(b, true)],
    ]);
  }
  const down = b.row > a.row;
  const points: Point[] = [[ax, edge(a, !down)]];
  let x = ax;
  for (let row = a.row; row !== b.row; row += down ? 1 : -1) {
    const next = row + (down ? 1 : -1);
    const { turn } = rows[Math.max(row, next)];
    const near = lane(rows[next].lanes, x, bx);
    // A lane is wide enough for a route that is not exactly in its middle.
    const target = next === b.row ? bx : Math.abs(near - x) <= 2 ? x : near;
    points.push([x, turn], [target, turn]);
    x = target;
  }
  points.push([bx, edge(b, down)]);
  return path(points);
}

/** The lane with the shortest way. Of equal lanes, the one that is nearest to the end. */
function lane(lanes: number[], from: number, to: number) {
  const cost = (x: number) => Math.abs(x - from) + Math.abs(x - to) * 1.01;
  return lanes.reduce((best, x) => (cost(x) < cost(best) ? x : best));
}

/** A line through the points with round corners. */
function path(points: Point[]) {
  const line = points.filter(([x, y], index) => {
    const [before, after] = [points[index - 1], points[index + 1]];
    if (!before || !after) return true;
    const same = (axis: 0 | 1, value: number) =>
      Math.abs(before[axis] - value) < 1 && Math.abs(after[axis] - value) < 1;
    return !same(0, x) && !same(1, y);
  });
  let result = `M${line[0].map(round).join(" ")}`;
  for (let index = 1; index < line.length - 1; index++) {
    const [point, before, after] = [
      line[index],
      line[index - 1],
      line[index + 1],
    ];
    const toward = ([x, y]: Point) => {
      const length = Math.hypot(x - point[0], y - point[1]);
      const share = length ? Math.min(7, length / 2) / length : 0;
      return [
        point[0] + (x - point[0]) * share,
        point[1] + (y - point[1]) * share,
      ];
    };
    result += `L${toward(before).map(round).join(" ")}Q${point.map(round).join(" ")} ${toward(after).map(round).join(" ")}`;
  }
  return `${result}L${line.at(-1)!.map(round).join(" ")}`;
}
const round = (value: number) => Math.round(value * 10) / 10;
