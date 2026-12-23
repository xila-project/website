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

/** A block with its share of the width of the line. */
type Line = (BlockId | [BlockId, number])[];
interface LayerLines {
  label: string;
  wide: Line[];
  phone: Line[];
  height?: { wide: number; phone: number };
}

export const LAYERS: LayerLines[] = [
  {
    label: "Applications",
    height: { wide: 48, phone: 30 },
    wide: [
      [
        ["guest", 2.1],
        ["home", 1.4],
        ["dashboard", 1.1],
        "shells",
        "settings",
        "manager",
        ["installer", 1.5],
      ],
    ],
    phone: [
      [["guest", 1.7], "dashboard"],
      ["home", "installer"],
      ["shells", "settings", "manager"],
    ],
  },
  {
    label: "Runtime",
    wide: [[["engine", 1.3], "wasi", "calls"]],
    phone: [
      [
        ["engine", 1.75],
        ["wasi", 0.95],
        ["calls", 1.3],
      ],
    ],
  },
  {
    label: "Core",
    wide: [
      [
        "tasks",
        "memory",
        "executables",
        "users",
        "accounts",
        "time",
        "log",
        "lifecycle",
      ],
      [
        ["graphics", 1.2],
        "audio",
        ["files", 1.3],
        "little",
        ["network", 1.1],
        "signatures",
        ["crash", 1.2],
        ["neural", 1.3],
        ["bluetooth", 1.1],
      ],
    ],
    phone: [
      ["tasks", "memory", "users"],
      ["accounts", "time", "log"],
      ["executables", "lifecycle", "audio"],
      ["graphics", ["files", 1.1], "network"],
      ["little", "signatures", "bluetooth"],
      ["crash", "neural"],
    ],
  },
  {
    label: "Drivers",
    height: { wide: 32, phone: 24 },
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
      ],
      [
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
      ["touch", "display", "gpio", "wifi"],
      ["pwm", "adc", "dac", "speaker"],
      ["uart", "i2c", "spi", "can"],
      ["wire", "usb", "clock", "card"],
      ["storage", "watchdog", "power"],
    ],
  },
  {
    label: "Hardware",
    height: { wide: 92, phone: 70 },
    wide: [[["panel", 1.4], "pin", "processor", "flash", "radio"]],
    phone: [
      [["panel", 1.4], "pin"],
      ["processor", "flash", "radio"],
    ],
  },
];

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface Drawing {
  name: "wide" | "phone";
  width: number;
  height: number;
  gap: number;
  layers: (Box & { label: string })[];
  blocks: Record<BlockId, Box>;
}

const SHAPES = {
  wide: {
    width: 1200,
    side: 128,
    top: 9,
    pad: 9,
    gap: 9,
    between: 17,
    height: 40,
  },
  phone: {
    width: 360,
    side: 6,
    top: 17,
    pad: 6,
    gap: 6,
    between: 7,
    height: 26,
  },
};

export function arrange(name: "wide" | "phone"): Drawing {
  const shape = SHAPES[name];
  const blocks = {} as Record<BlockId, Box>;
  const layers: Drawing["layers"] = [];
  let y = 0;
  for (const layer of LAYERS) {
    const start = y;
    y += shape.top;
    const lines = layer[name];
    for (const [number, line] of lines.entries()) {
      // The second hardware line of a phone has no picture.
      const pictures = layer.label === "Hardware" && number === 0;
      const height =
        layer.label === "Hardware" && !pictures
          ? shape.height
          : (layer.height?.[name] ?? shape.height);
      const items = line.map((item) =>
        Array.isArray(item) ? item : ([item, 1] as const),
      );
      const share =
        (shape.width -
          shape.side -
          shape.pad -
          (items.length - 1) * shape.gap) /
        items.reduce((sum, [, weight]) => sum + weight, 0);
      let x = shape.side;
      for (const [id, weight] of items) {
        blocks[id] = { x, y, width: weight * share, height };
        x += weight * share + shape.gap;
      }
      y += height + shape.gap;
    }
    y += shape.pad - shape.gap;
    layers.push({
      label: layer.label,
      x: 0,
      y: start,
      width: shape.width,
      height: y - start,
    });
    y += shape.between;
  }
  return {
    name,
    width: shape.width,
    height: y - shape.between,
    gap: shape.gap,
    layers,
    blocks,
  };
}

/**
 * A route leaves the first block, turns in the space beside the second block
 * and enters it. The blocks cover the part that goes behind them.
 */
export function route({ blocks, gap }: Drawing, from: BlockId, to: BlockId) {
  const [a, b] = [blocks[from], blocks[to]];
  const [ax, bx] = [a.x + a.width / 2, b.x + b.width / 2];
  const down = b.y > a.y;
  const same = b.y === a.y;
  const start = down ? a.y + a.height : a.y;
  const end = down || same ? b.y : b.y + b.height;
  const turn = down || same ? b.y - gap / 2 : b.y + b.height + gap / 2;
  if (Math.abs(ax - bx) < 1) return `M${ax} ${start}V${end}`;
  return `M${round(ax)} ${start}V${round(turn)}H${round(bx)}V${end}`;
}
const round = (value: number) => Math.round(value * 10) / 10;
