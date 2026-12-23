// Icon map of the sidebar pages, shared by scripts/generate-page-icons.mjs
// (which renders src/styles/page-icons.css) and the page-icon check in
// tests/page-icons.test.mjs. Keys are page hrefs: pages in `links`, and the
// overview pages of the collapsible sidebar groups in `groups`. Section
// overviews (Tutorials, How-to guides...) have no icon.
//
// Icon rules (checked by tests/page-icons.test.mjs):
// - Use only the outline icons of `outlineIcons`. Do not use a brand logo or
//   a file type icon: the sidebar would mix two icon families, and a logo of
//   a tool (Docker, PowerShell, PlatformIO) suggests that Xila needs it.
// - One icon has one meaning. Two pages share an icon only when they are about
//   the same subject. List such pages in `sharedIcons`.
import { sidebar } from "./sidebar.mjs";

export const links = {
  "/documentation/": "open-book",
  "/about/": "information",

  "/tutorials/native/": "desktop",
  "/tutorials/browser/": "window",
  "/tutorials/first-application/": "rocket",

  "/how-to/install-on-a-board/": "download",
  "/how-to/look-after-a-panel/": "approve-check",
  "/how-to/use-xila-device/": "link",
  "/how-to/control-gpio-pins/": "analytics",
  "/how-to/setup-development/": "laptop",
  "/how-to/integrate-host/": "puzzle",
  "/how-to/write-device-driver/": "list-format",
  "/how-to/build-native/": "add-document",
  "/how-to/build-guest/": "add-document",
  "/how-to/build-on-github/": "add-document",
  "/how-to/add-shortcut/": "star",
  "/how-to/run-guest/": "mobile-android",
  "/how-to/package-application/": "padlock",
  "/how-to/submit-package/": "approve-check-circle",
  "/how-to/run-xila-with-docker/": "cloud-download",
  "/how-to/contribute-core/": "code-branch",
  "/how-to/debug-native/": "magnifier",
  "/how-to/manage-browser-disks/": "database",
  "/how-to/write-documentation/": "pencil",

  "/api/": "notes",
  "/reference/api/": "notes",
  "/reference/supported-hardware/": "list-format",
  "/reference/firmware-size/": "analytics",
  "/reference/network-exposure/": "rss",
  "/reference/debugging/": "magnifier",
  "/reference/host/": "puzzle",
  "/reference/guest/": "mobile-android",
  "/reference/shell/": "forward-slash",
  "/reference/package-format/": "document",
  "/reference/development-commands/": "laptop",
  "/reference/wasm-runtime/": "server",
  "/reference/headless-runtime/": "cloud-download",
  "/reference/graphics-bindings/": "pen",

  "/explanation/architecture/components/": "magnifier",
  "/explanation/architecture/schematic/": "random",
  "/explanation/architecture/guest-applications/": "mobile-android",
  "/explanation/development-environments/": "laptop",
  "/explanation/browser-storage/": "database",
  "/explanation/package-management/": "padlock",
  "/explanation/security/": "padlock",
  "/explanation/integration-work/": "puzzle",
};

export const groups = {
  "/explanation/architecture/": "bars",
  "/explanation/architecture/subsystems/": "setting",
  "/explanation/architecture/libraries/": "notes",
  "/explanation/architecture/drivers/": "list-format",
  "/explanation/architecture/executables/": "mobile-android",
};

export const pages = { ...links, ...groups };

// The outline icons of Starlight that the sidebar may use.
export const outlineIcons = new Set([
  "add-document",
  "analytics",
  "approve-check",
  "approve-check-circle",
  "bars",
  "cloud-download",
  "code-branch",
  "database",
  "desktop",
  "document",
  "download",
  "forward-slash",
  "information",
  "laptop",
  "link",
  "list-format",
  "magnifier",
  "mobile-android",
  "notes",
  "open-book",
  "padlock",
  "pen",
  "pencil",
  "puzzle",
  "random",
  "rocket",
  "rss",
  "server",
  "setting",
  "star",
  "window",
]);

// Icons that mark more than one page, with the common subject of the pages.
export const sharedIcons = {
  magnifier: {
    subject: "inspection",
    hrefs: [
      "/how-to/debug-native/",
      "/reference/debugging/",
      "/explanation/architecture/components/",
    ],
  },
  analytics: {
    subject: "hardware measurements",
    hrefs: ["/how-to/control-gpio-pins/", "/reference/firmware-size/"],
  },
  "add-document": {
    subject: "building applications",
    hrefs: [
      "/how-to/build-guest/",
      "/how-to/build-native/",
      "/how-to/build-on-github/",
    ],
  },
  puzzle: {
    subject: "host integration",
    hrefs: [
      "/how-to/integrate-host/",
      "/reference/host/",
      "/explanation/integration-work/",
    ],
  },
  "mobile-android": {
    subject: "applications",
    hrefs: [
      "/how-to/run-guest/",
      "/reference/guest/",
      "/explanation/architecture/guest-applications/",
      "/explanation/architecture/executables/",
    ],
  },
  "cloud-download": {
    subject: "the headless runtime",
    hrefs: ["/how-to/run-xila-with-docker/", "/reference/headless-runtime/"],
  },
  laptop: {
    subject: "the development environment",
    hrefs: [
      "/how-to/setup-development/",
      "/reference/development-commands/",
      "/explanation/development-environments/",
    ],
  },
  database: {
    subject: "browser storage",
    hrefs: ["/how-to/manage-browser-disks/", "/explanation/browser-storage/"],
  },
  notes: {
    subject: "Rust libraries and their API documentation",
    hrefs: ["/api/", "/reference/api/", "/explanation/architecture/libraries/"],
  },
  padlock: {
    subject: "signing, verification and security",
    hrefs: [
      "/how-to/package-application/",
      "/explanation/package-management/",
      "/explanation/security/",
    ],
  },
  "list-format": {
    subject: "hardware",
    hrefs: [
      "/how-to/write-device-driver/",
      "/reference/supported-hardware/",
      "/explanation/architecture/drivers/",
    ],
  },
};

// Sidebar pages that have no icon on purpose: the overview of each
// documentation section, and the pages inside the collapsible architecture
// groups (subsystems, libraries, drivers, executables).
const sectionOverviews = new Set([
  "/tutorials/",
  "/how-to/",
  "/reference/",
  "/explanation/",
]);
const collapsibleGroupBases = [
  "/explanation/architecture/subsystems/",
  "/explanation/architecture/libraries/",
  "/explanation/architecture/drivers/",
  "/explanation/architecture/executables/",
];

export function sidebarLinks(items = sidebar) {
  return items.flatMap((entry) =>
    entry.items ? sidebarLinks(entry.items) : [entry.link],
  );
}

export function missingPageIcons(items = sidebar, iconMap = pages) {
  return sidebarLinks(items).filter(
    (href) =>
      !sectionOverviews.has(href) &&
      !collapsibleGroupBases.some((base) => href.startsWith(base)) &&
      !(href in iconMap),
  );
}

export function pageIconErrors(items = sidebar, iconMap = pages) {
  return missingPageIcons(items, iconMap).map(
    (href) =>
      `${href}: no icon; add an entry to the links map in scripts/page-icons.mjs, then run node scripts/generate-page-icons.mjs`,
  );
}

export function iconRuleErrors(iconMap = pages, shared = sharedIcons) {
  const errors = [];
  const pagesByIcon = new Map();
  for (const [href, icon] of Object.entries(iconMap)) {
    if (!outlineIcons.has(icon)) {
      errors.push(
        `${href}: icon "${icon}" is not an outline icon; choose one from outlineIcons in scripts/page-icons.mjs`,
      );
    }
    pagesByIcon.set(icon, [...(pagesByIcon.get(icon) ?? []), href]);
  }
  for (const [icon, hrefs] of pagesByIcon) {
    const declared = shared[icon]?.hrefs ?? [];
    if (
      hrefs.length > 1 &&
      [...hrefs].sort().join() !== [...declared].sort().join()
    ) {
      errors.push(
        `icon "${icon}" marks ${hrefs.join(", ")}; use one icon for one meaning or declare the shared subject in sharedIcons`,
      );
    }
  }
  for (const [icon, { subject }] of Object.entries(shared)) {
    if ((pagesByIcon.get(icon)?.length ?? 0) < 2) {
      errors.push(`shared icon "${icon}" must mark at least two pages`);
    }
    if (!subject?.trim()) {
      errors.push(`shared icon "${icon}" must have a subject`);
    }
  }
  return errors;
}
