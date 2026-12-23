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
  /** The joke after the description. Datasheet mode hides it (record 0028). */
  remark?: string;
  sampleData?: true;
}

export const FEATURED_APPLICATIONS: FeaturedApplication[] = [
  {
    id: "home-assistant",
    title: "Home Assistant",
    description: "Lights, pumps and media players.",
    sampleData: true,
  },
  {
    id: "dashboard",
    title: "Dashboard",
    description: "Grafana values over time.",
    sampleData: true,
  },
  {
    id: "story-writer",
    title: "Story Writer",
    description: "A small language model.",
  },
  {
    id: "synth",
    title: "Synth",
    description: "Plays eight voices.",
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
];
