/**
 * Network exposure of each board image of one development release of
 * Platforms (decision record 0051). The page
 * /reference/network-exposure/ renders these rows.
 *
 * The facts come from the code at the revisions below, not from a network
 * capture. Update `RELEASE`, the revisions, the line numbers and the rows
 * together. tests/network-exposure.test.mjs compares the board list with the
 * release boards of the website, and `features` with a Platforms checkout.
 */

export const RELEASE = "development-2026-12-30-f8cd411f24";

/**
 * The WT32-SC01 Plus image that the release publishes. It holds verified
 * HTTPS and the SSH server, so it is larger than the measured build. The firmware size page reads
 * this value.
 */
export const PUBLISHED_IMAGE = {
  board: "wt32-sc01-plus",
  release: RELEASE,
  bytes: 3_786_928,
};

// The commit of the release tag, and the commits that its Cargo.lock holds.
export const REVISIONS = {
  platforms: "f8cd411f2477a2559a020a5072870c2e26fd1bf1",
  core: "a7a2e5d5fbf5896ecff4f42d234bb89acf660c09",
  applications: "408cc6ded421ad59d3e853715866a5b8289907e2",
} as const;

export const GROUPS = [
  { identifier: "interfaces", title: "Network interfaces and radios" },
  { identifier: "listeners", title: "Listening ports and services" },
  { identifier: "automatic", title: "Outbound traffic without a user action" },
  { identifier: "action", title: "Outbound traffic after a user action" },
  { identifier: "diagnostic", title: "Diagnostic and file transports" },
] as const;

export type GroupIdentifier = (typeof GROUPS)[number]["identifier"];

export interface Source {
  label: string;
  href: string;
}

export interface Row {
  /** The interface, service, destination or transport. */
  item: string;
  /** The default state, the condition and the switch. */
  state: string;
  sources: Source[];
}

export interface Features {
  wifi: boolean;
  multicastDns: boolean;
  verifiedHttps: boolean;
  secureShellServer: boolean;
  packageInstaller: boolean;
  consoleTransfer: boolean;
}

export interface BoardExposure {
  features: Features;
  rows: Record<GroupIdentifier, Row[]>;
}

const NONE = "None found in the code.";

function source(
  repository: keyof typeof REVISIONS,
  path: string,
  lines?: string,
): Source {
  const anchor = lines ? `#${lines}` : "";
  return {
    label: path.split("/").slice(-2).join("/"),
    href: `https://github.com/xila-project/${repository}/blob/${REVISIONS[repository]}/${path}${anchor}`,
  };
}

const platforms = (path: string, lines?: string) =>
  source("platforms", path, lines);
const core = (path: string, lines?: string) => source("core", path, lines);
const applications = (path: string, lines?: string) =>
  source("applications", path, lines);
const row = (item: string, state: string, ...sources: Source[]): Row => ({
  item,
  state,
  sources,
});

const SECURE_BOOT: Source = {
  label: "platforms#350",
  href: "https://github.com/xila-project/platforms/issues/350",
};

const FIRMWARE = "firmware/espressif/src/lib.rs";
const WIFI = "drivers/espressif/src/wifi";
const manifest = (board: string, lines: string) =>
  platforms(`examples/boards/${board}/Cargo.toml`, lines);
const boardFirmware = (board: string, lines: string) =>
  platforms(`examples/boards/${board}/src/firmware.rs`, lines);
const login = applications(
  "executables/shell/command_line/src/commands/authentication.rs",
  "L235-L258",
);
const LOGIN =
  "The shell asks for a login. On a system without accounts, the first login creates the first account.";

// Rows of an image that starts no network interface.
function offline(sourceOfFeatures: Source) {
  return {
    interfaces: [
      row(
        "Wi-Fi",
        "Not built in this image. The firmware starts no radio.",
        sourceOfFeatures,
      ),
      row(
        "Bluetooth",
        NONE,
        platforms("drivers/espressif/Cargo.toml", "L52-L55"),
      ),
    ],
    listeners: [
      row("TCP, UDP and ICMP", `${NONE} No interface.`, sourceOfFeatures),
    ],
    automatic: [
      row("All destinations", `${NONE} No interface.`, sourceOfFeatures),
    ],
    action: [
      row("All destinations", `${NONE} No interface.`, sourceOfFeatures),
    ],
  };
}

// Rows that every image with Wi-Fi shares.
const station = (state: string) => [
  row(
    "Wi-Fi station `wlan0` (Cargo feature `wifi`). The firmware has no access point mode.",
    `${state} The station joins a network only with a saved profile in \`/configuration/system/wifi.json\`. A fresh image has none.`,
    platforms(`${WIFI}/mod.rs`, "L53-L63"),
    platforms(`${WIFI}/controller.rs`, "L321-L342"),
    platforms("tools/fs_image/src/main.rs", "L307-L334"),
  ),
  row(
    "Bluetooth",
    `${NONE} The radio library is built with its Wi-Fi feature only.`,
    platforms("drivers/espressif/Cargo.toml", "L52-L55"),
  ),
];

const DHCP_LISTENER = row(
  "DHCP client, UDP port 68",
  "On.",
  platforms(`${WIFI}/mod.rs`, "L93-L101"),
  core("subsystems/network/src/manager/stack.rs", "L397-L411"),
);
const ECHO = row(
  "ICMP echo (ping) reply",
  "On when the interface has an address. The firmware has no separate switch.",
  core("subsystems/network/Cargo.toml", "L42"),
);
const NO_TCP = row(
  "TCP",
  `${NONE} No program in the image opens a listening TCP socket.`,
  platforms("firmware/espressif/src/applications.rs", "L34-L150"),
);

const DHCP_REQUEST = row(
  "DHCP requests, UDP port 67, broadcast",
  "After the station joins a network.",
  platforms(`${WIFI}/mod.rs`, "L93-L101"),
);
const TIME = [
  row(
    "Network time (SNTP): `pool.ntp.org`, UDP port 123",
    "After the interface has an address, then every hour. `/configuration/system/sntp.json` sets other servers.",
    platforms(FIRMWARE, "L994-L1008"),
    core("subsystems/network/src/sntp/configuration.rs", "L29-L52"),
  ),
  row(
    "DNS queries to the server of the DHCP lease",
    "Before network time requests, to resolve the server name.",
    core("subsystems/network/src/sntp/service.rs", "L255-L275"),
  ),
];
const REGISTRY_IDLE = row(
  "Package registry, update checks and telemetry",
  `${NONE} No boot step sends a request to them.`,
  platforms(FIRMWARE, "L891-L1024"),
);

const SHELL_COMMANDS = "`web_request`, `ping` and `dns_resolve` shell commands";
const shellCommandSource = applications(
  "executables/shell/command_line/src/commands/mod.rs",
  "L291-L306",
);
const NO_HTTPS = row(
  "HTTPS, including `package` downloads",
  "Not possible. The image has no HTTPS client.",
  platforms(FIRMWARE, "L942-L970"),
  platforms("firmware/espressif/build.rs"),
);
const wifiCommand = row(
  "`wifi` shell command",
  "Scans for access points. Only root can join a network: first open a root shell with `sudo /applications/executables/command_line_shell`.",
  applications(
    "executables/shell/command_line/src/commands/mod.rs",
    "L352-L355",
  ),
  platforms(`${WIFI}/controller.rs`, "L630-L646"),
  applications(
    "executables/shell/command_line/src/commands/wifi.rs",
    "L226-L252",
  ),
  platforms("firmware/espressif/src/applications.rs", "L40-L48"),
);

const uart = (board: string, pins: string, line: string) =>
  row(
    `Serial console: UART0 at 115200 baud, ${pins}`,
    `On. ${LOGIN}`,
    platforms(`examples/boards/${board}/README.md`, "L10-L11"),
    boardFirmware(board, line),
    login,
  );
const downloadMode = (board: string, state: string) =>
  row(
    "ROM download mode over the same port",
    `${state} The host tool talks to the chip ROM, so no Xila login applies. No Secure Boot and no flash encryption: a computer on this port can read and replace the firmware and the files.`,
    platforms(`examples/boards/${board}/manifest.toml`, "L4-L7"),
    SECURE_BOOT,
  );
const noTransfer = (from: Source) =>
  row(
    "Console file transfer (`transfer`, used by `xila device`)",
    "Not built in this image.",
    from,
  );
const transfer = (lines: string, decision: string) =>
  row(
    "Console file transfer (`transfer`, used by `xila device`)",
    "Built, but off until an account of the `sudo` group enables it, with `sudo transfer enable` or from the connected computer after a sign-in. Without a sign-in, a session only gives facts about the board and its firmware, and can create the first account when none exists. Writes, removals and runs need root or a `sudo` group member. Screen capture and input injection are not built.",
    platforms("mise.ci.toml", lines),
    applications("executables/transfer/README.md", "L8-L82"),
    platforms(`documentation/decisions/${decision}.md`),
  );
const WITHOUT_NETWORK_PATH =
  "0088-console-file-transfer-in-releases-without-a-network-path";
const noDebug = (from: Source) =>
  row(
    "Debug interface (JTAG)",
    `${NONE} The firmware does not configure or disable it.`,
    from,
  );

export const BOARD_EXPOSURE: Record<string, BoardExposure> = {
  "esp32-generic": {
    features: {
      wifi: false,
      multicastDns: false,
      verifiedHttps: false,
      secureShellServer: false,
      packageInstaller: true,
      consoleTransfer: true,
    },
    rows: {
      ...offline(manifest("esp32-generic", "L24-L40")),
      diagnostic: [
        uart("esp32-generic", "TX GPIO1, RX GPIO3", "L58"),
        downloadMode("esp32-generic", "On."),
        transfer("L264-L271", WITHOUT_NETWORK_PATH),
        noDebug(boardFirmware("esp32-generic", "L33-L99")),
      ],
    },
  },
  "esp32-s3-generic": {
    features: {
      wifi: true,
      multicastDns: false,
      verifiedHttps: false,
      secureShellServer: false,
      packageInstaller: true,
      consoleTransfer: true,
    },
    rows: {
      interfaces: station("The radio is on at boot."),
      listeners: [DHCP_LISTENER, ECHO, NO_TCP],
      automatic: [DHCP_REQUEST, ...TIME, REGISTRY_IDLE],
      action: [
        row(
          SHELL_COMMANDS,
          "The host that you name. `web_request` can use `http://` only.",
          shellCommandSource,
        ),
        wifiCommand,
        row(
          "Applications that you install",
          "A WebAssembly application can send HTTP requests to any host through `/devices/network/http_client`. The image ships no application.",
          platforms(FIRMWARE, "L917-L933"),
          applications("libraries/guest_interface/src/endpoint.rs", "L14-L47"),
          platforms("mise.toml", "L471-L483"),
        ),
        NO_HTTPS,
      ],
      diagnostic: [
        uart("esp32-s3-generic", "TX GPIO43, RX GPIO44", "L68"),
        downloadMode("esp32-s3-generic", "On."),
        transfer("L273-L280", WITHOUT_NETWORK_PATH),
        noDebug(boardFirmware("esp32-s3-generic", "L28-L141")),
      ],
    },
  },
  "esp32-c3-generic": {
    features: {
      wifi: true,
      multicastDns: false,
      verifiedHttps: false,
      secureShellServer: false,
      packageInstaller: false,
      consoleTransfer: false,
    },
    rows: {
      interfaces: station("The radio is on at boot."),
      listeners: [DHCP_LISTENER, ECHO, NO_TCP],
      automatic: [DHCP_REQUEST, ...TIME, REGISTRY_IDLE],
      action: [
        row(
          SHELL_COMMANDS,
          "The host that you name. `web_request` can use `http://` only.",
          shellCommandSource,
        ),
        wifiCommand,
        NO_HTTPS,
      ],
      diagnostic: [
        uart("esp32-c3-generic", "TX GPIO21, RX GPIO20", "L28"),
        downloadMode("esp32-c3-generic", "On."),
        noTransfer(platforms("mise.ci.toml", "L282-L286")),
        noDebug(boardFirmware("esp32-c3-generic", "L18-L65")),
      ],
    },
  },
  "esp32-c6-generic": {
    features: {
      wifi: false,
      multicastDns: false,
      verifiedHttps: false,
      secureShellServer: false,
      packageInstaller: true,
      consoleTransfer: true,
    },
    rows: {
      ...offline(manifest("esp32-c6-generic", "L24-L38")),
      diagnostic: [
        uart("esp32-c6-generic", "TX GPIO16, RX GPIO17", "L28"),
        downloadMode("esp32-c6-generic", "On."),
        transfer("L288-L295", WITHOUT_NETWORK_PATH),
        noDebug(boardFirmware("esp32-c6-generic", "L18-L63")),
      ],
    },
  },
  "wt32-sc01": {
    features: {
      wifi: false,
      multicastDns: false,
      verifiedHttps: false,
      secureShellServer: false,
      packageInstaller: true,
      consoleTransfer: true,
    },
    rows: {
      ...offline(manifest("wt32-sc01", "L55-L77")),
      diagnostic: [
        row(
          "Serial console: UART0",
          `On. ${LOGIN}`,
          boardFirmware("wt32-sc01", "L76"),
          platforms("examples/boards/wt32-sc01/README.md", "L121-L122"),
          login,
        ),
        downloadMode("wt32-sc01", "On."),
        transfer("L242-L251", WITHOUT_NETWORK_PATH),
        noDebug(boardFirmware("wt32-sc01", "L52-L218")),
      ],
    },
  },
  "wt32-sc01-plus": {
    features: {
      wifi: true,
      multicastDns: true,
      verifiedHttps: true,
      secureShellServer: true,
      packageInstaller: true,
      consoleTransfer: true,
    },
    rows: {
      interfaces: station(
        "The radio is on at boot. It stays off when the saved power policy is light sleep and there is no profile.",
      ),
      listeners: [
        row(
          "Multicast DNS responder, UDP port 5353 (Cargo feature `multicast-dns`)",
          'On. `"enabled": false` in `/configuration/system/multicast_dns.json` stops it.',
          manifest("wt32-sc01-plus", "L65-L103"),
          core("subsystems/network/src/multicast_dns/service.rs", "L410-L418"),
          core(
            "subsystems/network/src/multicast_dns/configuration.rs",
            "L33-L49",
          ),
        ),
        DHCP_LISTENER,
        ECHO,
        row(
          "SSH server, TCP port 22 (Cargo feature `secure-shell-server`)",
          "Built, but off: no port is open. An account of the `sudo` group starts it with `sudo secure_shell enable`, and the setting stays after a restart. It then accepts keys only, until `sudo secure_shell enable passwords`.",
          manifest("wt32-sc01-plus", "L65-L103"),
          platforms(FIRMWARE, "L1173-L1183"),
          applications("executables/secure_shell_server/README.md", "L7-L20"),
          applications(
            "executables/secure_shell_server/src/server.rs",
            "L82-L128",
          ),
        ),
        row(
          "Other TCP ports",
          `${NONE} No other program in the image opens a listening TCP socket.`,
          platforms("firmware/espressif/src/applications.rs", "L34-L150"),
        ),
      ],
      automatic: [
        DHCP_REQUEST,
        ...TIME,
        row(
          "Multicast DNS probes and announcements of `<host name>.local` to 224.0.0.251, UDP port 5353",
          "After the interface has an address.",
          platforms(FIRMWARE, "L1010-L1023"),
          core("subsystems/network/src/multicast_dns/service.rs", "L436-L466"),
        ),
        REGISTRY_IDLE,
      ],
      action: [
        row(
          "`package search`, `info`, `install` and `upgrade`: `registry.xila.dev`, HTTPS",
          "The image configures this registry. You can add others.",
          platforms("tools/fs_image/repositories/xila.json"),
          applications("executables/package/README.md", "L47-L55"),
        ),
        row(
          "Package archives: `xila-project.github.io`, `github.com` and `release-assets.githubusercontent.com`, HTTPS",
          "`package install` and `package upgrade` download them.",
          platforms("trust/README.md", "L32-L36"),
        ),
        row(
          "Weather application: `geocoding-api.open-meteo.com` and `api.open-meteo.com`, HTTPS",
          "When you press Refresh.",
          applications("executables/weather/src/api.rs", "L8-L25"),
          applications("executables/weather/src/interface.rs", "L546-L579"),
        ),
        row(SHELL_COMMANDS, "The host that you name.", shellCommandSource),
        row(
          "Wi-Fi panel of Settings and of the first boot assistant",
          "Scans for access points and joins the network that you select. The assistant starts a scan by itself when a `sudo` account logs in, until you close it once.",
          applications("executables/settings/src/first_boot.rs", "L147-L158"),
          applications(
            "executables/settings/src/tabs/network/wifi.rs",
            "L130-L137",
          ),
        ),
        row(
          "Applications that you install, for example Dashboard and Home Assistant",
          "The server that you configure, again at each refresh period. An `http://` address sends the requests, the access token and the password of a sign-in without encryption.",
          applications("executables/dashboard/README.md", "L78-L82"),
          applications("executables/dashboard/README.md", "L185"),
          applications("executables/home_assistant/README.md", "L103-L162"),
          applications("executables/home_assistant/README.md", "L240-L242"),
        ),
      ],
      diagnostic: [
        row(
          "Serial console over the chip's USB Serial/JTAG controller (`303a:1001`), USB-C port",
          `On. ${LOGIN}`,
          platforms("examples/boards/wt32-sc01-plus/README.md", "L223-L225"),
          boardFirmware("wt32-sc01-plus", "L146-L154"),
          login,
        ),
        downloadMode("wt32-sc01-plus", "On. espflash can start it over USB."),
        transfer("L253-L262", "0061-console-file-transfer-in-plus-images"),
        row(
          "microSD card, mounted at `/media/sd_card`",
          "On when a card with LittleFS is in the slot at boot.",
          platforms("firmware/espressif/src/sd_card.rs", "L1-L19"),
          boardFirmware("wt32-sc01-plus", "L298-L304"),
        ),
        row(
          "Debug interface (JTAG) of the USB Serial/JTAG controller",
          "The firmware uses the controller for the console. The code does not disable its debug function.",
          boardFirmware("wt32-sc01-plus", "L146-L154"),
        ),
      ],
    },
  },
  "nano-33-ble": {
    features: {
      wifi: false,
      multicastDns: false,
      verifiedHttps: false,
      secureShellServer: false,
      packageInstaller: false,
      consoleTransfer: false,
    },
    rows: (() => {
      const features = platforms("examples/nano_33_ble/Cargo.toml", "L55-L58");
      const none = (item: string) =>
        row(item, `${NONE} The image has no network stack.`, features);
      return {
        interfaces: [
          row(
            "Radios and network interfaces",
            `${NONE} The firmware starts no radio.`,
            features,
          ),
        ],
        listeners: [none("TCP, UDP and ICMP")],
        automatic: [none("All destinations")],
        action: [none("All destinations")],
        diagnostic: [
          row(
            "Serial console over USB CDC-ACM (`1209:0001`)",
            `On. ${LOGIN}`,
            platforms("examples/nano_33_ble/src/firmware.rs", "L138-L153"),
            login,
          ),
          row(
            "Arduino bootloader over the same USB port",
            "On. Opening the port at 1200 baud, or a double press of reset, starts it. No Xila login applies. A computer on this port can write new firmware.",
            platforms("examples/nano_33_ble/src/board.rs", "L84-L90"),
            platforms("examples/nano_33_ble/README.md", "L94-L100"),
          ),
          noTransfer(platforms("examples/nano_33_ble/Cargo.toml", "L25-L52")),
          row(
            "Debug interface (SWD)",
            "The firmware leaves the debug port as it is. It does not write `UICR.APPROTECT`.",
            platforms("examples/nano_33_ble/src/firmware.rs", "L73-L74"),
          ),
        ],
      };
    })(),
  },
};
