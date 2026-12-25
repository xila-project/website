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
    name: "Peak memory with two applications",
    source: issue("platforms", 608),
  },
  {
    name: "Delay from an interrupt to a task",
    source: issue("platforms", 608),
  },
  { name: "Boot time", source: issue("platforms", 756) },
  { name: "Idle current", source: issue("platforms", 347) },
];

const exposure = {
  label: "Network exposure",
  href: "/reference/network-exposure/",
};

export const NETWORK_FACTS = [
  {
    name: "Network of the WT32-SC01 Plus",
    value: `Wi-Fi station, 2.4 GHz. DHCP, DNS, network time (SNTP), multicast DNS, ping reply. No TCP port listens. Default image of ${RELEASE}.`,
    source: exposure,
  },
  {
    name: "HTTPS",
    value:
      "The WT32-SC01 Plus development image checks certificates. A build of your own needs your trust anchor key. No board test of it is recorded.",
    source: exposure,
  },
];

export const UPDATE_FACTS = [
  {
    name: "Application update",
    value: "One signed package. The firmware does not change.",
    source: {
      label: "Package management",
      href: "/explanation/package-management/",
    },
  },
  {
    name: "Signatures",
    value:
      "Ed25519 and SLH-DSA-SHA2-128s, both required by the official registry. Its keys are interim keys.",
    source: {
      label: "root.json of the registry",
      href: "https://github.com/xila-project/registry/blob/main/root.json",
    },
  },
  {
    name: "Firmware update over the network",
    value: "Not available. A computer must be connected to the board.",
    source: issue("platforms", 349),
  },
  {
    name: "Verified boot",
    value: "Not available. No board checks its firmware at boot.",
    source: issue("platforms", 350),
  },
  {
    name: "Package upgrade on a board",
    value: "No recorded test.",
    source: {
      label: "Hardware test record",
      href: "/reference/supported-hardware/#hardware-test-record",
    },
  },
];
