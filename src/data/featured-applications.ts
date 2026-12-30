/*
 * The applications that the home page shows (decision record 0057). The name
 * and the size come from the registry, the capture from public/screens/.
 * `sampleData` marks a capture with the test data of the application, not of
 * a live service.
 */
export interface FeaturedApplication {
  /** The last part of the package name, and the name of the capture. */
  id: string;
  title: string;
  description: string;
  sampleData?: true;
}

/**
 * Six sides of the system: pins, a neural network, sound, the network, time and
 * files. Story Writer is not here, because it needs PSRAM and an optional
 * feature.
 * Dashboard and Home Assistant are not here, because the first screen and the
 * three products show them (decision record 0070).
 */
export const FEATURED_APPLICATIONS: FeaturedApplication[] = [
  {
    id: "hardware-lab",
    title: "Hardware Lab",
    description: "Sets and reads the GPIO pins.",
  },
  {
    id: "digits",
    title: "Digits",
    description: "Reads a digit with a neural network.",
  },
  {
    id: "synth",
    title: "Synth",
    description: "Plays notes from a keyboard on the screen.",
  },
  {
    id: "weather",
    title: "Weather",
    description: "Shows the forecast for a location.",
    sampleData: true,
  },
  {
    id: "clock",
    title: "Clock",
    description: "Has alarms, a stopwatch and a countdown timer.",
  },
  {
    id: "text-editor",
    title: "Text Editor",
    description: "Edits the files of the user.",
  },
];
