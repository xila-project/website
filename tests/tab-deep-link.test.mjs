import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

// src/components/TabDeepLink.astro uses internals of Starlight's tabs, which
// are not a public interface (issue #175). A Starlight update can rename them.
// The build then passes and links into a tab stop selecting it. These tests
// make such an update fail.
const read = (path) =>
  fs.readFileSync(
    new URL(`../node_modules/@astrojs/starlight/dist/${path}`, import.meta.url),
    "utf8",
  );

const MESSAGE =
  "Starlight changed its tabs. Check src/components/TabDeepLink.astro and " +
  "a link into a board tab of the installation guide, then update this test.";

test("Starlight tabs keep the members that the deep link uses", () => {
  const tabs = read("user-components/Tabs.astro");
  for (const internal of [
    "customElements.define('starlight-tabs', StarlightTabs)",
    "<starlight-tabs data-sync-key={syncKey}>",
    "tabs: HTMLAnchorElement[];",
    "switchTab(newTab: HTMLAnchorElement | null | undefined, index: number, shouldSync = true)",
    "'starlight-synced-tabs__'",
  ]) {
    assert.ok(tabs.includes(internal), `${MESSAGE} Missing: ${internal}`);
  }
});

test("Starlight tab panels keep the attributes that the deep link reads", () => {
  const processor = read("user-components/tabs-processor.js");
  for (const internal of [
    'properties["aria-labelledby"] = ids.tabId',
    'properties.role = "tabpanel"',
  ]) {
    assert.ok(processor.includes(internal), `${MESSAGE} Missing: ${internal}`);
  }
});
