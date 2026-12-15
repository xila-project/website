import assert from "node:assert/strict";
import test from "node:test";

import {
  iconRuleErrors,
  missingPageIcons,
  pageIconErrors,
} from "../scripts/page-icons.mjs";

test("every sidebar page outside the section overviews and the collapsible groups has an icon", () => {
  assert.deepEqual(pageIconErrors(), []);
});

test("a sidebar page without an icon fails with a message naming the page and the map", () => {
  const sidebar = [
    {
      label: "How-to guides",
      items: [{ label: "Brand new page", link: "/how-to/brand-new-page/" }],
    },
  ];
  assert.deepEqual(missingPageIcons(sidebar), ["/how-to/brand-new-page/"]);
  assert.match(
    pageIconErrors(sidebar).join("\n"),
    /\/how-to\/brand-new-page\/.*scripts\/page-icons\.mjs/,
  );
});

test("section overviews and pages of the collapsible architecture groups need no icon", () => {
  const sidebar = [
    {
      label: "Tutorials",
      items: [{ label: "Overview", link: "/tutorials/" }],
    },
    {
      label: "Drivers",
      items: [
        { label: "Overview", link: "/explanation/architecture/drivers/" },
        { label: "Nordic", link: "/explanation/architecture/drivers/nordic/" },
      ],
    },
  ];
  assert.deepEqual(pageIconErrors(sidebar), []);
});

test("the sidebar uses outline icons only, and an icon with several pages names their common subject", () => {
  assert.deepEqual(iconRuleErrors(), []);
});

test("a brand logo or file type icon fails the icon rules", () => {
  assert.match(
    iconRuleErrors({ "/how-to/a/": "seti:docker" }).join("\n"),
    /seti:docker.*not an outline icon/,
  );
});

test("an icon that marks two unrelated pages fails the icon rules", () => {
  assert.match(
    iconRuleErrors({ "/how-to/a/": "rocket", "/how-to/b/": "rocket" }, {}).join(
      "\n",
    ),
    /rocket.*one icon for one meaning/,
  );
});

test("a declared shared icon that marks one page fails the icon rules", () => {
  assert.deepEqual(
    iconRuleErrors(
      { "/how-to/a/": "rocket" },
      { rocket: { subject: "launching applications", hrefs: ["/how-to/a/"] } },
    ),
    ['shared icon "rocket" must mark at least two pages'],
  );
});

test("a declared shared icon with a blank subject fails the icon rules", () => {
  assert.deepEqual(
    iconRuleErrors(
      { "/how-to/a/": "rocket", "/how-to/b/": "rocket" },
      { rocket: { subject: " ", hrefs: ["/how-to/a/", "/how-to/b/"] } },
    ),
    ['shared icon "rocket" must have a subject'],
  );
});
