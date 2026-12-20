// Captures: public/screens/README.md. A number is the archive size in bytes in
// the registry entry (registry dd09146, packages/dev/xila/<name>/<version>.json).
type Example = [
  file: string,
  title: string,
  description: string,
  origin: number | "Native Rust" | "WebAssembly / built from source",
];

export const examples: Example[] = [
  [
    "home-assistant",
    "Home Assistant",
    "Control lights, switches and a media player through the HTTP client device. Sample data.",
    151040,
  ],
  [
    "digits",
    "Digits",
    "Draw a digit. The application uses the neural network interface in the virtual file system to recognize it.",
    156160,
  ],
  [
    "synth",
    "Synth",
    "Play an eight-voice instrument through the audio playback device with a fixed memory budget.",
    51200,
  ],
  [
    "hardware-lab",
    "Hardware Lab",
    "Query a virtual pin through the GPIO device files. Not in the registry yet.",
    "WebAssembly / built from source",
  ],
  [
    "dashboard",
    "Dashboard",
    "Plot Grafana panel values over time. Default board firmware reaches Grafana over HTTP only. Sample data.",
    198656,
  ],
  [
    "weather",
    "Weather",
    "Get a forecast over verified HTTPS. The browser and native examples run it. Default board firmware has no HTTPS client.",
    82432,
  ],
  [
    "pixel-painter",
    "Pixel Painter",
    "Draw with touch input and save the image to a file.",
    54784,
  ],
  [
    "story-writer",
    "Story Writer",
    "Write a story from a prompt with a language model on the device.",
    580096,
  ],
  [
    "serpent",
    "Serpent",
    "Run a timed game loop with touch and keys. The tick starts at 200 ms.",
    60928,
  ],
  [
    "tile-merge",
    "Tile Merge",
    "Read swipe gestures and keep the best score in the application data directory.",
    51712,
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
  [
    "text-editor",
    "Text Editor",
    "Edit a UTF-8 file one 4 KiB page at a time, so memory use stays bounded.",
    62464,
  ],
  [
    "calculator",
    "Calculator",
    "Keep exact fractions, or round to 14 decimal digits. The interface has nine languages.",
    95744,
  ],
];
