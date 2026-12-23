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
  /** A part that no board has yet. */
  soon?: true;
}

const define = <Id extends string>(blocks: Record<Id, Block>) => blocks;
export const BLOCKS = define({
  guest: { title: "Your application", node: "guest", package: true },
  home: { title: "Home Assistant", node: "guest", package: true },
  dashboard: { title: "Dashboard", node: "guest", package: true },
  shells: { title: "Shells", node: "shells" },
  settings: { title: "Settings", node: "native-applications" },
  manager: { title: "Files", node: "native-applications" },
  installer: { title: "Package installer", node: "package-installer" },

  engine: { title: "WebAssembly engine", node: "wasm-runtime" },
  wasi: { title: "WASI host", node: "wasi-host" },
  calls: { title: "Graphics calls", node: "graphics-host" },

  tasks: { title: "Tasks", node: "task" },
  memory: { title: "Memory", node: "memory" },
  executables: { title: "Executables", node: "executable" },
  users: { title: "Users", node: "users" },
  accounts: { title: "Accounts", node: "authentication" },
  time: { title: "Time", node: "time" },
  log: { title: "Log", node: "log" },
  lifecycle: { title: "Lifecycle", node: "lifecycle" },
  graphics: { title: "Graphics", node: "graphics" },
  audio: { title: "Audio" },
  files: { title: "File system", node: "virtual-file-system" },
  little: { title: "LittleFS", node: "little-fs" },
  network: { title: "Network", node: "network" },
  signatures: { title: "Signatures", node: "package-verification" },
  crash: { title: "Crash reports", node: "crash" },
  neural: { title: "Neural network" },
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

/** A block with its share of the width of the line. */
type Line = (BlockId | [BlockId, number])[];
interface LayerLines {
  label: string;
  /** The form of the blocks that have no form of their own in SHAPES. */
  shape: Shape;
  wide: Line[];
  phone: Line[];
  height: { wide: number; phone: number };
}

export const LAYERS: LayerLines[] = [
  {
    label: "Applications",
    shape: "window",
    height: { wide: 66, phone: 30 },
    wide: [
      [
        ["guest", 1.9],
        ["home", 1.4],
        ["dashboard", 1.2],
        "shells",
        "settings",
        "manager",
        ["installer", 1.5],
      ],
    ],
    phone: [
      [["guest", 1.45], "home"],
      ["dashboard", "shells"],
      ["settings", "manager", ["installer", 1.6]],
    ],
  },
  {
    label: "Runtime",
    shape: "gate",
    height: { wide: 48, phone: 30 },
    wide: [[["engine", 1.2], "wasi", "calls"]],
    phone: [
      [
        ["engine", 1.75],
        ["wasi", 1.05],
        ["calls", 1.35],
      ],
    ],
  },
  {
    label: "Core",
    shape: "plate",
    height: { wide: 42, phone: 27 },
    wide: [
      [
        "tasks",
        ["memory", 1.1],
        ["executables", 1.3],
        "users",
        ["accounts", 1.15],
        "time",
        ["log", 0.9],
        ["lifecycle", 1.1],
      ],
      [
        "graphics",
        ["audio", 0.8],
        ["files", 1.05],
        ["little", 0.85],
        "network",
        ["signatures", 1.05],
        ["crash", 1.3],
        ["neural", 1.4],
        ["bluetooth", 1.1],
      ],
    ],
    phone: [
      ["tasks", "memory", "users"],
      ["accounts", "time", "log"],
      [["executables", 1.1], "lifecycle", ["audio", 0.9]],
      ["graphics", ["files", 1.05], "network"],
      ["little", "signatures", "bluetooth"],
      ["crash", ["neural", 1.05]],
    ],
  },
  {
    label: "Drivers",
    shape: "pad",
    height: { wide: 55, phone: 42 },
    wide: [
      [
        "touch",
        "display",
        "speaker",
        "gpio",
        "pwm",
        "adc",
        "dac",
        "uart",
        "i2c",
        "spi",
        "can",
        "wire",
        "storage",
        "card",
        "wifi",
        "usb",
        "clock",
        "watchdog",
        "power",
      ],
    ],
    phone: [
      ["touch", "display", "gpio", "pwm", "wifi", "speaker"],
      ["adc", "dac", "uart", "i2c", "spi", "can", "wire"],
      ["usb", "card", "clock", "storage", "watchdog", "power"],
    ],
  },
  {
    label: "Hardware",
    shape: "chip",
    height: { wide: 92, phone: 72 },
    wide: [
      [
        ["panel", 1.7],
        ["pin", 0.8],
        ["processor", 1.3],
        "flash",
        ["radio", 0.8],
      ],
    ],
    phone: [
      [["panel", 1.5], "pin"],
      ["processor", ["flash", 1.2], ["radio", 0.8]],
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
  blocks: Record<BlockId, Box & { row: number }>;
}

const SIZES = {
  wide: { width: 1200, side: 128, top: 9, pad: 9, gap: 9, between: 14 },
  phone: { width: 360, side: 6, top: 17, pad: 6, gap: 6, between: 7 },
};

export function arrange(name: "wide" | "phone"): Drawing {
  const size = SIZES[name];
  const blocks = {} as Drawing["blocks"];
  const layers: Drawing["layers"] = [];
  const rows: Row[] = [];
  let y = 0;
  for (const layer of LAYERS) {
    const start = y;
    y += size.top;
    // The pads have a free space around them, so they need no gap.
    const gap = layer.shape === "pad" ? 0 : size.gap;
    const space = layer.shape === "pad" ? 4 : size.gap;
    for (const [number, line] of layer[name].entries()) {
      // The second hardware line of a phone has no pictures.
      const height =
        layer.shape === "chip" && number > 0 ? 32 : layer.height[name];
      const items = line.map((item) =>
        Array.isArray(item) ? item : ([item, 1] as const),
      );
      const share =
        (size.width - size.side - size.pad - (items.length - 1) * gap) /
        items.reduce((sum, [, weight]) => sum + weight, 0);
      let x = size.side;
      const lanes = [x - size.pad / 2];
      for (const [id, weight] of items) {
        const width = weight * share;
        blocks[id] = {
          x,
          y,
          width,
          height,
          shape: SHAPES[id] ?? layer.shape,
          row: rows.length,
        };
        x += width + gap;
        lanes.push(x - gap / 2);
      }
      lanes[lanes.length - 1] = size.width - size.pad / 2;
      // Between two layers, the space inside the lower layer has its label.
      const turn = number > 0 ? y - space / 2 : start - size.between / 2;
      rows.push({ top: y, bottom: y + height, turn, lanes });
      y += height + space;
    }
    y += size.pad - space;
    layers.push({ label: layer.label, y: start, height: y - start });
    y += size.between;
  }
  return {
    name,
    width: size.width,
    height: y - size.between,
    rows,
    layers,
    blocks,
  };
}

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
              : 0.62;
  return [...text].reduce((sum, letter) => sum + em(letter), 0) * size;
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
    const target = next === b.row ? bx : lane(rows[next].lanes, x, bx);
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
