/*
 * The applications that the home page shows (decision record 0057). The name
 * and the size come from the registry, the capture from public/screens/.
 * `sampleData` marks a capture with the test data of the application, not of
 * a live service.
 */
export interface FeaturedApplication {
  /** The last part of the package name, and the name of the capture. */
  id: string;
  /** The product screen, in a card that shows each pixel of its capture. */
  large?: true;
  title: string;
  description: string;
  sampleData?: true;
}

/**
 * One product screen comes first and is large. Dashboard is not here, because
 * the first screen of the page shows it (decision record 0066).
 */
export const FEATURED_APPLICATIONS: FeaturedApplication[] = [
  {
    id: "home-assistant",
    large: true,
    title: "Home Assistant",
    description:
      "Controls the heating, lights, blinds and media players of a Home Assistant server.",
    sampleData: true,
  },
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
];
