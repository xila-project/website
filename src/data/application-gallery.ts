// Capture sources and test data are recorded in public/screens/README.md.
type Example = [
  file: string,
  title: string,
  description: string,
  runtime?: "Native Rust",
];

export const examples: Example[] = [
  [
    "home-assistant",
    "Home Assistant",
    "Control lights, switches and a media player over the network. Sample data.",
  ],
  [
    "digits",
    "Digits",
    "Draw a digit. The application uses the neural network interface in the virtual file system to recognize it.",
  ],
  [
    "synth",
    "Synth",
    "Play an eight-voice instrument with a fixed memory budget.",
  ],
  [
    "hardware-lab",
    "Hardware Lab",
    "Read a virtual pin and query the modes its driver supports.",
  ],
  [
    "dashboard",
    "Dashboard",
    "Plot Grafana panel values over time. Sample data.",
  ],
  ["weather", "Weather", "Get a forecast through the HTTPS client device."],
  [
    "pixel-painter",
    "Pixel Painter",
    "Draw with touch input and save the image to a file.",
  ],
  [
    "story-writer",
    "Story Writer",
    "Write a story from a prompt on the device.",
  ],
  ["serpent", "Serpent", "Steer a growing line across a 32 by 20 grid."],
  [
    "tile-merge",
    "Tile Merge",
    "Use swipes or arrow keys to combine matching tiles.",
  ],
  [
    "activity",
    "Activity",
    "Track tasks, processor load and allocator usage.",
    "Native Rust",
  ],
  [
    "terminal",
    "Terminal and shell",
    "List devices and run native or WebAssembly programs.",
    "Native Rust",
  ],
  [
    "file-manager",
    "File manager",
    "Browse directories in the virtual file system.",
    "Native Rust",
  ],
  ["text-editor", "Text Editor", "Edit a UTF-8 file one 4 KiB page at a time."],
  [
    "calculator",
    "Calculator",
    "Evaluate an expression in a WebAssembly guest.",
  ],
];
