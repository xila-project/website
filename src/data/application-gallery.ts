// Captures and sample data: public/screens/README.md.
type Example = [
  file: string,
  title: string,
  description: string,
  origin:
    | "WebAssembly"
    | "WebAssembly / package"
    | "Native Rust"
    | "WebAssembly / built from source",
];

export const examples: Example[] = [
  [
    "dashboard",
    "Dashboard",
    "Plot Grafana panel values over time through the HTTP client. Sample data.",
    "WebAssembly / package",
  ],
  [
    "home-assistant",
    "Home Assistant",
    "Control lights, switches and a media player through the HTTP client device. Sample data.",
    "WebAssembly / package",
  ],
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
    "hardware-lab",
    "Hardware Lab",
    "Configure and read a virtual pin through the GPIO device files.",
    "WebAssembly / built from source",
  ],
  [
    "weather",
    "Weather",
    "Get a forecast over verified HTTPS in the browser. Sample data.",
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
    "Write a simple story with a 260,000-parameter language model. No board test is recorded.",
    "WebAssembly",
  ],
  [
    "serpent",
    "Serpent",
    "Steer the snake with touch controls or a keyboard.",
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
    "List files and devices, and run native or WebAssembly programs.",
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
