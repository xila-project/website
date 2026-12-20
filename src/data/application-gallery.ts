// Captures and sample data: public/screens/README.md.
type Example = [
  file: string,
  title: string,
  description: string,
  origin: "WebAssembly" | "Native Rust" | "WebAssembly / built from source",
];

export const examples: Example[] = [
  [
    "synth",
    "Synth",
    "Play an eight-voice instrument through the audio playback device with a fixed memory budget.",
    "WebAssembly",
  ],
  [
    "digits",
    "Digits",
    "Draw a digit. The application uses the neural network interface in the virtual file system to recognize it.",
    "WebAssembly",
  ],
  [
    "activity",
    "Activity",
    "Track tasks, processor load and allocator usage.",
    "Native Rust",
  ],
  [
    "home-assistant",
    "Home Assistant",
    "Control lights, switches and a media player through the HTTP client device. Sample data.",
    "WebAssembly",
  ],
  [
    "hardware-lab",
    "Hardware Lab",
    "Read a virtual pin through the GPIO device files.",
    "WebAssembly / built from source",
  ],
  [
    "dashboard",
    "Dashboard",
    "Plot Grafana panel values over time through the HTTP client. Sample data.",
    "WebAssembly",
  ],
  [
    "weather",
    "Weather",
    "Get a forecast over verified HTTPS in the browser. For the native example, supply your trust store key.",
    "WebAssembly",
  ],
  [
    "pixel-painter",
    "Pixel Painter",
    "Draw with touch input and save the image to a file.",
    "WebAssembly",
  ],
  [
    "story-writer",
    "Story Writer",
    "Write a story from a prompt with a language model on the device.",
    "WebAssembly",
  ],
  [
    "serpent",
    "Serpent",
    "Run a timed game loop with touch and keys. The tick starts at 200 ms.",
    "WebAssembly",
  ],
  [
    "tile-merge",
    "Tile Merge",
    "Read swipe gestures and keep the best score in the application data directory.",
    "WebAssembly",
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
  [
    "text-editor",
    "Text Editor",
    "Edit a UTF-8 file one 4 KiB page at a time, so memory use stays bounded.",
    "WebAssembly",
  ],
  [
    "calculator",
    "Calculator",
    "Keep exact fractions. Give other results with 14 significant digits. The interface has nine languages.",
    "WebAssembly",
  ],
];
