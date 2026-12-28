/**
 * The facts of the datasheet of the home page that no other data file holds
 * (decision record 0028). Each row names its source. Sizes come from
 * firmware-measurements.json, limits from limits.ts and boards from
 * hardware.ts.
 *
 * Read each source again before you change DATASHEET_FACTS_CHECKED.
 */
import { RELEASE } from "./network-exposure.ts";

export const DATASHEET_FACTS_CHECKED = "2026-12-25";

const issue = (repository: string, number: number) => ({
  label: `${repository} issue ${number}`,
  href: `https://github.com/xila-project/${repository}/issues/${number}`,
});

/** The values that no record holds. Each one links the issue that tracks it. */
export const NOT_MEASURED = [
  {
    name: "peak memory with two applications",
    source: issue("platforms", 608),
  },
  { name: "interrupt delay", source: issue("platforms", 608) },
  { name: "boot time", source: issue("platforms", 756) },
  { name: "idle current", source: issue("platforms", 347) },
];

/**
 * The WT32-SC01 Plus image that the release publishes. It holds verified
 * HTTPS, so it is larger than the measured build. The firmware size page and
 * the datasheet read this value.
 */
export const PUBLISHED_IMAGE = {
  board: "wt32-sc01-plus",
  release: RELEASE,
  bytes: 3_596_368,
};

/** Read in the code. No network capture confirms it. */
export const NETWORK = {
  "wt32-sc01": { wifi: "None", protocols: "None" },
  "wt32-sc01-plus": {
    wifi: "2.4 GHz station. One installation from the registry on 27 December 2026, with an earlier build",
    protocols:
      "DHCP, DNS, SNTP, multicast DNS, HTTPS in the published image. No network capture",
  },
} as const;

export const SIGNATURES = {
  value:
    "Ed25519 and SLH-DSA-SHA2-128s, both required. The official keys are interim keys.",
  source: {
    label: "root.json of the registry",
    href: "https://github.com/xila-project/registry/blob/main/root.json",
  },
};

export const APPLICATION_UPDATE = {
  value:
    "One signed package. The firmware does not change. No upgrade on a board is recorded yet.",
  source: {
    label: "Package management",
    href: "/explanation/package-management/",
  },
};

export const FIRMWARE_UPDATE = {
  value:
    "Not available yet. A computer must be connected to the board. No board verifies its firmware at boot.",
  source: issue("platforms", 349),
};
