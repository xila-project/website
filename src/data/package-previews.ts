// What the package catalog shows about an application that the registry does
// not supply. The facts come from the README, the shortcut and the source of
// each application at the tag of the version of its row, for example
// xila.dashboard-v0.5.1 in Applications. The captures come from
// public/screens/README.md.
// When the registry has a newer version, stalePreviews() reports the row.
import { PRODUCT_START, PRODUCT_START_QUERY } from "./demonstration-entries.ts";

interface Preview {
  /** The file of the capture in public/screens, 480 by 320 pixels without a size in its name. */
  screen?: string;
  /** The capture shows the test data of the application, not a live service. */
  sampleData?: true;
  /** For an application without a capture: some of its default key combinations. */
  keys?: [action: string, keys: string][];
  /**
   * The package is not on the desktop of the browser demonstration at the
   * start, and its install command ran there with the version of the row.
   */
  installsInDemonstration?: true;
  /** The start of the browser demonstration that opens it as the only screen. */
  startsInDemonstration?: string;
  version: string;
  /** What the application needs from the device or the network. */
  needs?: string;
  // What the version of the row cannot do, and how to set it up. The package
  // page shows both for that version only.
  limits?: string[];
  setup?: string[];
}

const startAtBoot =
  "To start the application at boot, make it the startup application. It then runs without a login and replaces the graphical shell.";

export const previews: Record<string, Preview> = {
  "dev.xila.calculator": {
    screen: "calculator",
    version: "0.7.1",
    needs: "a touch screen",
  },
  "dev.xila.clock": {
    screen: "clock",
    version: "0.6.1",
    needs: "a touch screen",
  },
  "dev.xila.dashboard": {
    screen: "dashboard-line-720x496",
    sampleData: true,
    // The version with this start has Dashboard on its desktop.
    ...(PRODUCT_START
      ? { startsInDemonstration: PRODUCT_START_QUERY }
      : { installsInDemonstration: true as const }),
    version: "0.5.1",
    needs: "a Grafana server, a token and a network",
    limits: [
      "It reads data through a Grafana server and sends PromQL queries. The data source must be Prometheus or a compatible one.",
      "An address that starts with http:// sends the token without encryption. Use it only on a network that you trust.",
    ],
    setup: [
      "In Grafana, create a service account with the Viewer role and add a token to it.",
      "Install the package.",
      "On the settings screen, enter the Grafana address, the data source uid and the token. Then import a dashboard or add panels. Use the IP address of the server, not a .local name.",
      startAtBoot,
    ],
  },
  "dev.xila.digits": {
    screen: "digits",
    version: "0.6.1",
    needs: "a touch screen and a neural network device",
  },
  "dev.xila.hardware-lab": {
    screen: "hardware-lab",
    version: "0.2.1",
    needs: "a touch screen and GPIO pins",
  },
  "dev.xila.home-assistant": {
    screen: "home-assistant",
    sampleData: true,
    installsInDemonstration: true,
    version: "0.5.1",
    needs:
      "a Home Assistant server, a user account or an access token, and a network",
    limits: [
      "It controls lights, switches, input booleans, scenes, scripts, media players, thermostats (climate) and covers. Another entity shows its value only.",
      "It has no control for the mode or the presets of a thermostat, or for the position or the tilt of a cover.",
      "It shows at most 24 entities.",
      "The settings have no lock. A person at the screen can change the entities and delete the token. A saved token does not show. A separate Home Assistant user for the device limits the damage.",
      "The sign-in works only for the users of Home Assistant itself. For another login provider, use a long-lived access token.",
      "An address that starts with http:// sends the password and the tokens without encryption. Use it only on a network that you trust.",
    ],
    setup: [
      "Install the package.",
      "On the settings screen, enter the server address, then sign in with a Home Assistant user name and password. If Home Assistant asks for the code of the second factor, enter it and sign in again. A long-lived access token can replace the sign-in. Use the IP address of the server, not a .local name.",
      "Add the entities and save. To select them from a list in the application, use an administrator account.",
      startAtBoot,
    ],
  },
  "dev.xila.pixel-painter": {
    screen: "pixel-painter",
    version: "0.6.1",
    needs: "a touch screen",
  },
  "dev.xila.serpent": {
    screen: "serpent",
    version: "0.2.1",
    needs: "a screen, with touch or a keyboard",
  },
  "dev.xila.shortcuts": {
    keys: [
      ["Lock screen", "Win+L"],
      ["Screenshot", "Win+Shift+S"],
      ["Switch window", "Alt+Tab"],
      ["Show desktop", "Win+D"],
    ],
    version: "0.6.0",
    needs:
      "firmware that acts as a USB or Bluetooth keyboard, and a user who is root or in the sudo group",
  },
  "dev.xila.story-writer": {
    screen: "story-writer",
    version: "0.2.1",
    needs: "PSRAM and a neural network device for language models",
  },
  "dev.xila.synth": {
    screen: "synth",
    version: "0.6.1",
    needs: "a touch screen, and an audio output for the sound",
  },
  "dev.xila.text-editor": {
    screen: "text-editor",
    version: "0.6.1",
    needs: "a touch screen and free space for a copy of the file",
  },
  "dev.xila.tile-merge": {
    screen: "tile-merge",
    version: "0.2.1",
    needs: "a screen, with touch or a keyboard",
  },
  "dev.xila.weather": {
    screen: "weather",
    sampleData: true,
    version: "0.7.1",
    needs: "a network with HTTPS access to Open-Meteo",
  },
};

/**
 * The order of the catalog: the screens of a product first, then the tools,
 * then the games. A package without a place comes after them, by its name.
 */
const ORDER = [
  "dashboard",
  "home-assistant",
  "hardware-lab",
  "weather",
  "text-editor",
  "digits",
  "clock",
  "calculator",
  "shortcuts",
  "story-writer",
  "synth",
  "pixel-painter",
  "serpent",
  "tile-merge",
].map((name) => `dev.xila.${name}`);

export function byUse(first: { name: string }, second: { name: string }) {
  const place = ({ name }: { name: string }) =>
    ORDER.includes(name) ? ORDER.indexOf(name) : ORDER.length;
  return (
    place(first) - place(second) || first.name.localeCompare(second.name, "en")
  );
}

const parts = (version: string) => version.split(".").map(Number);

/**
 * The requirements of a version. A patch release keeps the requirements of its
 * minor version. For another minor version, the page shows nothing until
 * someone reads its README.
 */
export function requirements(name: string, version: string) {
  const preview = previews[name];
  if (!preview) return undefined;
  const [major, minor] = parts(version);
  const [checkedMajor, checkedMinor] = parts(preview.version);
  return major === checkedMajor && minor === checkedMinor
    ? preview.needs
    : undefined;
}

/** The packages of the registry whose row is missing or older. */
export function stalePreviews(
  packages: { name: string; latestVersion: string }[],
) {
  return packages.flatMap(({ name, latestVersion }) => {
    const checked = previews[name]?.version;
    if (!checked) return [`${name} ${latestVersion} has no row`];
    const latest = parts(latestVersion);
    const change = parts(checked).map((part, index) => latest[index] - part);
    return (change.find((difference) => difference !== 0) ?? 0) > 0
      ? [`${name} ${latestVersion} is newer than the row (${checked})`]
      : [];
  });
}
