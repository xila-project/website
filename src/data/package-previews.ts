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
}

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
