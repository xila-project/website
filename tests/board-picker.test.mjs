import assert from "node:assert/strict";
import fs from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

// The script of the picker (src/components/BoardPicker.astro), without its
// types, so that a test runs the words of the page itself.
const source = fs.readFileSync(
  path.join(ROOT, "src", "components", "BoardPicker.astro"),
  "utf8",
);
const script = stripTypeScriptTypes(
  source.match(/<script>([\s\S]*?)<\/script>/)[1],
);

// A small DOM that holds the markup of the picker: enough for the script to
// run, no more. The hidden attribute reflects its property, as in a browser.
class Element {
  constructor(tag, attributes = {}) {
    this.tagName = tag.toUpperCase();
    this.attributes = { ...attributes };
    this.dataset = {};
    for (const [name, value] of Object.entries(attributes)) {
      if (name.startsWith("data-"))
        this.dataset[
          name
            .slice(5)
            .replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())
        ] = value;
    }
    this.children = [];
    this.parent = null;
    this.listeners = new Map();
    this.classes = new Set(
      (attributes.class ?? "").split(/\s+/).filter(Boolean),
    );
    this.disabled = "disabled" in attributes;
    this.checked = "checked" in attributes;
    this.value = attributes.value ?? "";
    this.textContent = "";
    this.id = attributes.id ?? "";
    this.scrolled = 0;
  }
  get hidden() {
    return "hidden" in this.attributes;
  }
  set hidden(value) {
    if (value) this.attributes.hidden = "";
    else delete this.attributes.hidden;
  }
  get classList() {
    const classes = this.classes;
    return {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
      contains: (name) => classes.has(name),
    };
  }
  append(child) {
    child.parent = this;
    this.children.push(child);
    return child;
  }
  setAttribute(name, value) {
    this.attributes[name] = String(value);
    if (name === "id") this.id = String(value);
  }
  getAttribute(name) {
    return name in this.attributes ? this.attributes[name] : null;
  }
  removeAttribute(name) {
    delete this.attributes[name];
  }
  addEventListener(name, listener) {
    if (!this.listeners.has(name)) this.listeners.set(name, []);
    this.listeners.get(name).push(listener);
  }
  dispatchEvent(event) {
    for (const listener of this.listeners.get(event.type) ?? [])
      listener(event);
    return true;
  }
  matches(selector) {
    let rest = selector;
    let notHidden = false;
    const not = /:not\(\[([\w-]+)\]\)/.exec(rest);
    if (not) {
      notHidden = true;
      rest = rest.replace(not[0], "");
    }
    const parts =
      rest.match(/[a-zA-Z][\w-]*|\.[\w-]+|\[[\w-]+(?:="[^"]*")?\]/g) ?? [];
    for (const part of parts) {
      if (part.startsWith(".")) {
        if (!this.classes.has(part.slice(1))) return false;
      } else if (part.startsWith("[")) {
        const attribute = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(part);
        const value = this.getAttribute(attribute[1]);
        if (
          attribute[2] === undefined ? value === null : value !== attribute[2]
        )
          return false;
      } else if (this.tagName !== part.toUpperCase()) return false;
    }
    if (notHidden && this.hidden) return false;
    return true;
  }
  querySelector(selector) {
    return this.querySelectorAll(selector)[0] ?? null;
  }
  querySelectorAll(selector) {
    const found = [];
    const walk = (element) => {
      for (const child of element.children) {
        if (child.matches(selector)) found.push(child);
        walk(child);
      }
    };
    walk(this);
    return found;
  }
  closest(selector) {
    let element = this;
    while (element) {
      if (element.matches(selector)) return element;
      element = element.parent;
    }
    return null;
  }
  scrollIntoView() {
    this.scrolled += 1;
  }
  focus() {}
  select() {}
}

// The markup of the tool, as BoardFlasherTool.astro and BoardPicker.astro
// render it: the picker with its list, and one panel per board with files.
// The selected board is the WT32-SC01 Plus; the Pico has no files.
function buildDom() {
  const document = new Element("#document");
  const tool = document.append(
    new Element("div", {
      "data-flasher-tool": "",
      "data-selected": "wt32-sc01-plus",
    }),
  );
  const picker = tool.append(new Element("div", { "data-picker": "" }));
  const input = picker.append(
    new Element("input", {
      id: "flasher-picker-input",
      type: "text",
      hidden: "",
      "data-picker-control": "",
      "data-input": "",
    }),
  );
  const list = picker.append(
    new Element("div", { id: "flasher-picker-list", "data-list": "" }),
  );
  list.append(new Element("p", { "data-empty": "", hidden: "" }));
  const boards = [
    {
      identifier: "wt32-sc01-plus",
      name: "WT32-SC01 Plus",
      chip: "esp32-s3",
      architecture: "xtensa",
      available: true,
    },
    {
      identifier: "esp32-s3-generic",
      name: "ESP32-S3 generic board",
      chip: "esp32-s3",
      architecture: "xtensa",
      available: true,
    },
    {
      identifier: "raspberry-pi-pico-2-w",
      name: "Raspberry Pi Pico 2 W",
      chip: "rp2350",
      architecture: "arm",
      available: false,
    },
  ];
  const options = [];
  for (const chip of ["esp32-s3", "rp2350"]) {
    const group = list.append(
      new Element("div", { "data-group": "", "data-chip": chip }),
    );
    group.append(
      new Element("p", {
        class: "picker-group-name",
        id: `flasher-group-${chip}`,
      }),
    );
    for (const board of boards.filter((entry) => entry.chip === chip)) {
      const option = group.append(
        new Element("div", {
          class: "picker-option",
          id: `flasher-option-${board.identifier}`,
          "data-option": "",
          "data-selected": String(board.identifier === "wt32-sc01-plus"),
          "data-available": String(board.available),
          "data-value": board.identifier,
          "data-architecture": board.architecture,
          "data-name": board.name,
          "data-text":
            `${board.name} ${board.identifier} ${chip}`.toLowerCase(),
        }),
      );
      options.push(option);
    }
  }
  picker.append(new Element("p", { "data-count": "" }));
  for (const architecture of ["xtensa", "arm"])
    picker.append(
      new Element("button", {
        type: "button",
        "aria-pressed": "false",
        "data-architecture": architecture,
        "data-picker-control": "",
      }),
    );
  const hidden = picker.append(new Element("div", { hidden: "" }));
  const radios = boards.map((board) =>
    hidden.append(
      new Element("input", {
        type: "radio",
        name: "flasher-target",
        value: board.identifier,
        "data-coming": String(!board.available),
        "data-name": board.name,
        ...(board.identifier === "wt32-sc01-plus" ? { checked: "" } : {}),
        ...(!board.available ? { disabled: "" } : {}),
      }),
    ),
  );
  const panels = boards
    .filter((board) => board.available)
    .map((board) => {
      const panel = tool.append(
        new Element("section", {
          id: board.identifier,
          class: "flasher-target",
          "data-target": board.identifier,
          ...(board.identifier === "wt32-sc01-plus" ? {} : { hidden: "" }),
        }),
      );
      panel.append(
        new Element("h4", {
          id: `flasher-target-${board.identifier}-recovery`,
        }),
      );
      return panel;
    });
  const getElementById = (id) => {
    let found = null;
    const walk = (element) => {
      for (const child of element.children) {
        if (child.id === id) {
          found = child;
          return;
        }
        walk(child);
        if (found) return;
      }
    };
    walk(document);
    return found;
  };
  document.getElementById = getElementById;
  return { document, tool, input, radios, panels, options };
}

// Runs the script of the picker against the markup and returns the handles
// that the tests need.
function run({ hash = "", stored = null } = {}) {
  const { document, tool, input, radios, panels, options } = buildDom();
  const calls = { replaceState: [], setItem: [] };
  const listeners = new Map();
  const sandbox = {
    document,
    location: { hash },
    history: {
      replaceState: (data, unused, url) => calls.replaceState.push(String(url)),
    },
    localStorage: {
      getItem: (key) =>
        key === "starlight-synced-tabs__board" ? stored : null,
      setItem: (key, value) => calls.setItem.push([key, String(value)]),
    },
    CustomEvent: class {
      constructor(type, options) {
        this.type = type;
        this.detail = options?.detail;
      }
    },
    addEventListener: (name, listener) => {
      if (!listeners.has(name)) listeners.set(name, []);
      listeners.get(name).push(listener);
    },
  };
  sandbox.window = sandbox;
  vm.runInNewContext(script, sandbox);
  const fire = (name, event = {}) =>
    (listeners.get(name) ?? []).forEach((listener) => listener(event));
  return {
    sandbox,
    calls,
    fire,
    tool,
    input,
    radios,
    panels,
    options,
    document,
  };
}

test("selects the board of the fragment when the page opens", () => {
  const { tool, input } = run({ hash: "#esp32-s3-generic" });
  assert.equal(tool.dataset.selected, "esp32-s3-generic");
  assert.equal(input.value, "ESP32-S3 generic board");
});

test("selects the board when the fragment changes on the open page", () => {
  const { sandbox, calls, fire, tool, input, panels } = run({
    hash: "#wt32-sc01-plus",
  });
  sandbox.location.hash = "#esp32-s3-generic";
  fire("hashchange");
  assert.equal(tool.dataset.selected, "esp32-s3-generic");
  assert.equal(input.value, "ESP32-S3 generic board");
  assert.equal(
    panels.find((panel) => panel.dataset.target === "esp32-s3-generic").hidden,
    false,
  );
  assert.equal(
    panels.find((panel) => panel.dataset.target === "wt32-sc01-plus").hidden,
    true,
  );
  // No history entry and no write of the fragment: the change of the
  // fragment and the selection cannot loop.
  assert.deepEqual(calls.replaceState, []);
  assert.deepEqual(calls.setItem, []);
});

test("selects the board of a recovery heading inside its panel", () => {
  const { sandbox, fire, tool, document } = run({ hash: "#wt32-sc01-plus" });
  sandbox.location.hash = "#flasher-target-esp32-s3-generic-recovery";
  fire("hashchange");
  assert.equal(tool.dataset.selected, "esp32-s3-generic");
  assert.equal(
    document.getElementById("flasher-target-esp32-s3-generic-recovery")
      .scrolled,
    1,
  );
});

test("leaves the selection alone while the flasher writes", () => {
  const { sandbox, fire, tool, radios } = run({ hash: "#wt32-sc01-plus" });
  // FlasherDevice.astro disables the targets while it writes.
  for (const radio of radios) radio.disabled = true;
  sandbox.location.hash = "#esp32-s3-generic";
  fire("hashchange");
  assert.equal(tool.dataset.selected, "wt32-sc01-plus");
});

test("does not select a board without files", () => {
  const { sandbox, fire, tool } = run({ hash: "#wt32-sc01-plus" });
  sandbox.location.hash = "#raspberry-pi-pico-2-w";
  fire("hashchange");
  assert.equal(tool.dataset.selected, "wt32-sc01-plus");
});

test("ignores a fragment that names no board", () => {
  const { sandbox, fire, tool } = run({ hash: "#wt32-sc01-plus" });
  sandbox.location.hash = "#no-such-element";
  fire("hashchange");
  assert.equal(tool.dataset.selected, "wt32-sc01-plus");
});
