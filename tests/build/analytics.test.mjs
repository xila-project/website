import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

import { fromHtml } from "hast-util-from-html";
import { select } from "hast-util-select";

const SERVER = "https://s.anneraud.fr";

// Runs the served script as a browser does for the built start page. The
// requests go to a list: no event reaches the analytics server.
async function runTracker() {
  const tag = select(
    'script[src="/scripts/umami.js"]',
    fromHtml(readFileSync("dist/index.html", "utf8")),
  );
  assert.ok(tag, "the start page loads the served script");
  const attributes = {
    "data-website-id": tag.properties.dataWebsiteId,
    "data-host-url": tag.properties.dataHostUrl,
  };
  const requests = [];
  const window = {
    screen: { width: 1280, height: 720 },
    navigator: { language: "en" },
    location: new URL("https://www.xila.dev/documentation/"),
    document: {
      title: "Documentation",
      referrer: "",
      readyState: "complete",
      currentScript: {
        src: "https://www.xila.dev/scripts/umami.js",
        getAttribute: (name) => attributes[name] ?? null,
      },
      addEventListener() {},
    },
    history: { pushState() {}, replaceState() {} },
    addEventListener() {},
  };
  window.top = window;
  vm.runInNewContext(readFileSync("dist/scripts/umami.js", "utf8"), {
    window,
    URL,
    setTimeout,
    fetch: async (address, options) => {
      requests.push({ address, ...options, body: JSON.parse(options.body) });
      return { json: async () => ({ cache: "token" }) };
    },
  });
  return { window, requests };
}

test("the served script sends a page view and the page feedback to the server", async () => {
  const { window, requests } = await runTracker();
  await window.umami.track("Page feedback", { helpful: "yes" });

  const [view, feedback] = requests;
  assert.equal(requests.length, 2);
  for (const request of requests) {
    assert.equal(request.address, `${SERVER}/api/send`);
    assert.equal(request.method, "POST");
    assert.equal(request.credentials, "omit");
    assert.ok(request.body.payload.website);
    assert.equal(request.body.payload.url, window.location.href);
  }
  assert.equal(view.body.payload.name, undefined);
  assert.equal(feedback.body.payload.name, "Page feedback");
  assert.equal(feedback.body.payload.data.helpful, "yes");
  assert.equal(window.umami.getSession().cache, "token");
});
