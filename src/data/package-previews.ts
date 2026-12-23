// Browser captures come from public/screens/README.md. Requirements come from
// executables/<application>/README.md in Applications at a72caea9352dffd59565b77ba165d87a6bdb7fdf.
// A browser capture illustrates the application. Only show requirements for
// the package version checked against that documentation.
// `installsInDemonstration` marks a package that is not on the desktop of the
// browser demonstration at the start, and whose install command was run there
// in Chromium with the version of the row.
// `sampleData` marks a capture that shows the test data of the application,
// not a live service (public/screens/README.md).
interface Preview {
  screen?: string;
  sampleData?: true;
  installsInDemonstration?: true;
  version: string;
  needs: string;
  // What the version of the row cannot do, and how to set it up. The package
  // page shows both for that version only. Check them against the released
  // source when the version changes.
  limits?: string[];
  setup?: string[];
}

const startAtBoot =
  "To start the application at boot, make it the startup application. It then runs without a login and replaces the graphical shell.";

export const previews: Record<string, Preview> = {
  "dev.xila.calculator": {
    screen: "calculator",
    version: "0.6.0",
    needs: "a screen for the on-screen keypad",
  },
  "dev.xila.clock": {
    screen: "clock",
    version: "0.5.1",
    needs: "a screen",
  },
  "dev.xila.dashboard": {
    screen: "dashboard",
    sampleData: true,
    installsInDemonstration: true,
    version: "0.4.1",
    needs: "a screen, network access to Grafana and a token",
    limits: [
      "It reads data through a Grafana server and sends PromQL queries. The data source must be Prometheus or a compatible one.",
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
    version: "0.5.1",
    needs: "a screen and a neural network device for recognition",
  },
  "dev.xila.home-assistant": {
    screen: "home-assistant",
    sampleData: true,
    installsInDemonstration: true,
    version: "0.4.1",
    needs: "a screen, network access to Home Assistant and a token",
    limits: [
      "It controls lights, switches, input booleans, scenes, scripts and media players.",
      "It has no control for a thermostat (climate) or a cover. Such an entity that you add by hand shows its state only.",
      "It shows at most 24 entities.",
      "A person at the screen can open the settings, read the saved token and change it.",
    ],
    setup: [
      "In Home Assistant, create a long-lived access token on the security page of your profile. To select entities from a list in the application, use an administrator account.",
      "Install the package.",
      "On the settings screen, enter the server address, the token and the entities. Use the IP address of the server, not a .local name.",
      startAtBoot,
    ],
  },
  "dev.xila.pixel-painter": {
    screen: "pixel-painter",
    version: "0.5.1",
    needs: "a screen. Saving drawings requires writable storage.",
  },
  "dev.xila.serpent": {
    screen: "serpent",
    version: "0.1.0",
    needs: "a screen",
  },
  "dev.xila.shortcuts": {
    version: "0.4.1",
    needs: "a screen and USB or Bluetooth input emulation",
  },
  "dev.xila.story-writer": {
    screen: "story-writer",
    version: "0.1.0",
    needs:
      "a screen, PSRAM and a neural network device with language model support",
  },
  "dev.xila.synth": {
    screen: "synth",
    version: "0.5.1",
    needs: "a screen. Sound requires audio output.",
  },
  "dev.xila.text-editor": {
    screen: "text-editor",
    version: "0.5.1",
    needs: "a screen and writable space for a working copy",
  },
  "dev.xila.tile-merge": {
    screen: "tile-merge",
    version: "0.1.1",
    needs: "a screen and swipe or arrow key input",
  },
  "dev.xila.weather": {
    screen: "weather",
    sampleData: true,
    version: "0.6.0",
    needs: "a screen and HTTPS access to Open-Meteo",
  },
};

export function requirements(name: string, version: string) {
  const preview = previews[name];
  return preview?.version === version ? preview.needs : undefined;
}

// Each application has its README in executables/<directory>/README.md of
// Applications, where the directory is the package name with underscores.
export function applicationReadme(name: string) {
  if (!previews[name]) return undefined;
  const directory = name.replace(/^dev\.xila\./, "").replaceAll("-", "_");
  return `https://github.com/xila-project/applications/blob/main/executables/${directory}/README.md`;
}
