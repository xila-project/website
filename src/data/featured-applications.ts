/*
 * The applications that the home page shows (decision record 0057). The name
 * and the size come from the registry, the capture from public/screens/.
 * `sampleData` marks a capture with the test data of the application, not of
 * a live service.
 */
export interface FeaturedApplication {
  /** The last part of the package name, and the name of the capture. */
  id: string;
  /** The capture of a large card. A size other than 480 by 320 is in its name. */
  large?: string;
  title: string;
  description: string;
  /** The joke after the description. Datasheet mode hides it (record 0028). */
  remark?: string;
  sampleData?: true;
}

/** The product screens come first and are large. The others are small. */
export const FEATURED_APPLICATIONS: FeaturedApplication[] = [
  {
    id: "dashboard",
    large: "dashboard-greenhouse-720x480",
    title: "Dashboard",
    description:
      "Values and charts from a Grafana server. The greenhouse is the same package as the packaging line above, with another configuration.",
    sampleData: true,
  },
  {
    id: "home-assistant",
    large: "home-assistant",
    title: "Home Assistant",
    description: "Heating, lights, blinds and media players.",
    sampleData: true,
  },
  {
    id: "hardware-lab",
    title: "Hardware Lab",
    description: "Sets and reads the GPIO pins.",
  },
  {
    id: "text-editor",
    title: "Text Editor",
    description: "Edits a file one 4 KiB page at a time.",
    remark: "Electron could not be reached for comment.",
  },
  {
    id: "digits",
    title: "Digits",
    description: "Reads a handwritten digit.",
  },
  {
    id: "synth",
    title: "Synth",
    description: "Plays eight voices.",
  },
];
