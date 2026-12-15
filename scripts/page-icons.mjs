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
  "/how-to/control-gpio-pins/": "random",
  "/how-to/setup-development/": "laptop",
  "/how-to/integrate-host/": "puzzle",
  "/how-to/build-guest/": "add-document",
  "/how-to/add-shortcut/": "star",
  "/how-to/run-guest/": "mobile-android",
  "/how-to/package-application/": "padlock",
  "/how-to/submit-package/": "external",
  "/how-to/run-xila-with-docker/": "cloud-download",
  "/how-to/contribute-core/": "code-branch",
  "/how-to/manage-browser-disks/": "database",
  "/how-to/write-documentation/": "pencil",

  "/api/": "notes",
  "/reference/api/": "link-alt",
  "/reference/supported-hardware/": "list-format",
  "/reference/host/": "puzzle",
  "/reference/guest/": "mobile-android",
  "/reference/shell/": "forward-slash",
  "/reference/package-format/": "document",
  "/reference/development-commands/": "forward-slash",
  "/reference/wasm-runtime/": "server",
  "/reference/headless-runtime/": "desktop",
  "/reference/graphics-bindings/": "sun",

  "/explanation/architecture/components/": "magnifier",
  "/explanation/architecture/guest-applications/": "mobile-android",
  "/explanation/development-environments/": "laptop",
  "/explanation/browser-storage/": "database",
  "/explanation/package-management/": "link",
};

export const groups = {
  "/explanation/architecture/": "bars",
  "/explanation/architecture/subsystems/": "setting",
  "/explanation/architecture/libraries/": "notes",
  "/explanation/architecture/drivers/": "list-format",
  "/explanation/architecture/executables/": "comment-alt",
};

export const pages = { ...links, ...groups };

// The outline icons of Starlight that the sidebar may use.
export const outlineIcons = new Set([
  "add-document",
  "bars",
  "cloud-download",
  "code-branch",
  "comment-alt",
  "database",
  "desktop",
  "document",
  "download",
  "external",
  "forward-slash",
  "information",
  "laptop",
  "link",
  "link-alt",
  "list-format",
  "magnifier",
  "mobile-android",
  "notes",
  "open-book",
  "padlock",
  "pencil",
  "puzzle",
  "random",
  "rocket",
  "server",
  "setting",
  "star",
  "sun",
  "window",
]);

// Icons that mark more than one page, with the common subject of the pages.
export const sharedIcons = {
  puzzle: {
    subject: "host integration",
    hrefs: ["/how-to/integrate-host/", "/reference/host/"],
  },
  "mobile-android": {
    subject: "guest applications",
    hrefs: [
      "/how-to/run-guest/",
      "/reference/guest/",
      "/explanation/architecture/guest-applications/",
    ],
  },
  "forward-slash": {
    subject: "commands",
    hrefs: ["/reference/shell/", "/reference/development-commands/"],
  },
  desktop: {
    subject: "the native runtime",
    hrefs: ["/tutorials/native/", "/reference/headless-runtime/"],
  },
  laptop: {
    subject: "the development environment",
    hrefs: [
      "/how-to/setup-development/",
      "/explanation/development-environments/",
    ],
  },
  database: {
    subject: "browser storage",
    hrefs: ["/how-to/manage-browser-disks/", "/explanation/browser-storage/"],
  },
  notes: {
    subject: "libraries and their API",
    hrefs: ["/api/", "/explanation/architecture/libraries/"],
  },
  "list-format": {
    subject: "hardware",
    hrefs: [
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
  return errors;
}
