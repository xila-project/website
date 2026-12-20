import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  checkCodeReference,
  SOURCE_REPOSITORY_NAMES,
  sourceCheckout,
} from "../scripts/source-checkouts.mjs";
import { drawing, symbols } from "../src/scripts/flow-layout.ts";

// Decision record 0036: the architecture schematic draws every block and step
// from one data file, so the file must stay consistent and point to real code.
const websiteRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const model = JSON.parse(
  fs.readFileSync(path.join(websiteRoot, "src/data/architecture.json"), "utf8"),
);

const layerIds = new Set(model.layers.map((layer) => layer.id));
const nodeIds = new Set(model.nodes.map((node) => node.id));

function documentationPageExists(route) {
  const base = path.join(
    websiteRoot,
    "src/content/docs",
    route.replace(/^\/|\/$/g, ""),
  );
  return [".md", ".mdx", "/index.md", "/index.mdx"].some((suffix) =>
    fs.existsSync(base + suffix),
  );
}

test("identifiers are unique and every reference resolves", () => {
  assert.equal(layerIds.size, model.layers.length, "duplicate layer");
  assert.equal(nodeIds.size, model.nodes.length, "duplicate node");
  for (const node of model.nodes) {
    assert.ok(
      layerIds.has(node.layer),
      `${node.id}: unknown layer ${node.layer}`,
    );
  }
  for (const edge of model.edges) {
    assert.ok(nodeIds.has(edge.from), `edge from unknown node ${edge.from}`);
    assert.ok(nodeIds.has(edge.to), `edge to unknown node ${edge.to}`);
  }
  const flowIds = new Set();
  for (const flow of model.flows) {
    assert.ok(!flowIds.has(flow.id), `duplicate flow ${flow.id}`);
    flowIds.add(flow.id);
    assert.ok(flow.steps.length > 1, `${flow.id}: a flow needs two steps`);
    for (const step of flow.steps) {
      assert.ok(
        nodeIds.has(step.node),
        `${flow.id}: unknown node ${step.node}`,
      );
      assert.ok(step.text.trim(), `${flow.id}: empty step text`);
    }
  }
});

test("every block connects to another block", () => {
  const connected = new Set();
  for (const { from, to } of model.edges) {
    assert.notEqual(from, to, from);
    connected.add(from);
    connected.add(to);
  }
  assert.deepEqual(connected, nodeIds);
});

test("every layer holds a node and every node has a description and a link", () => {
  for (const layer of model.layers) {
    assert.ok(
      model.nodes.some((node) => node.layer === layer.id),
      `empty layer ${layer.id}`,
    );
  }
  for (const node of model.nodes) {
    assert.ok(node.label.trim(), `${node.id}: empty label`);
    assert.ok(node.description.trim(), `${node.id}: empty description`);
    assert.ok(node.path || node.documentation, `${node.id}: no source or page`);
    if (node.path) {
      assert.ok(
        SOURCE_REPOSITORY_NAMES.includes(node.repository),
        `${node.id}: unknown repository ${node.repository}`,
      );
    }
    if (node.feature) {
      assert.ok(
        node.feature.name && node.feature.package,
        `${node.id}: feature`,
      );
    }
  }
});

test("every documentation link names a page of the site", () => {
  for (const node of model.nodes) {
    if (!node.documentation) continue;
    assert.match(node.documentation, /^\/.+\/$/, `${node.id}: route form`);
    assert.ok(
      documentationPageExists(node.documentation),
      `${node.id}: missing page ${node.documentation}`,
    );
  }
});

// Without checkouts, local runs skip this check, as `npm run docs:validate`
// does. CI checks out the five repositories and sets
// XILA_STRICT_SOURCE_REFERENCES, so a missing path fails the pull request.
test("every source path exists in its repository", () => {
  const references = model.nodes
    .filter((node) => node.path)
    .map((node) => [node.repository, node.path, node.id]);
  for (const source of model.sources) {
    const [repository, ...rest] = source.split("/");
    // CI does not check out the workspace.
    if (repository === "workspace") continue;
    assert.ok(
      SOURCE_REPOSITORY_NAMES.includes(repository),
      `source ${source}: unknown repository ${repository}`,
    );
    references.push([repository, rest.join("/"), `source ${source}`]);
  }
  for (const [repository, sourcePath, owner] of references) {
    const result = checkCodeReference(repository, sourcePath, { websiteRoot });
    assert.notEqual(result.status, "error", `${owner}: ${result.message}`);
  }
});

// The Cargo packages that the features of the model belong to.
const manifests = {
  xila: ["core", "core/Cargo.toml"],
  "xila-firmware-espressif": ["platforms", "firmware/espressif/Cargo.toml"],
};

// The names in the `[features]` table of a manifest.
function cargoFeatures(manifest) {
  const table = manifest.split(/^\[features\]$/m)[1]?.split(/^\[/m)[0] ?? "";
  return new Set(
    Array.from(table.matchAll(/^([\w-]+)\s*=/gm), (match) => match[1]),
  );
}

// Skips without checkouts, as the source check does.
test("every Cargo feature exists in its package", () => {
  for (const { id, feature } of model.nodes) {
    if (!feature) continue;
    assert.ok(
      Object.hasOwn(manifests, feature.package),
      `${id}: unknown package ${feature.package}`,
    );
    const [repository, file] = manifests[feature.package];
    const result = checkCodeReference(repository, file, { websiteRoot });
    if (result.status === "skipped") continue;
    assert.equal(result.status, "checked", `${id}: ${result.message}`);
    const manifest = fs.readFileSync(
      path.join(sourceCheckout(repository, { websiteRoot }), file),
      "utf8",
    );
    const features = cargoFeatures(manifest);
    for (const name of feature.name.split(" or ")) {
      assert.ok(
        features.has(name),
        `${id}: unknown feature ${name} of ${feature.package}`,
      );
    }
  }
});

test("a status is coming soon, and a flow names the part", () => {
  for (const item of [...model.nodes, ...model.flows]) {
    if (item.status === undefined) continue;
    assert.equal(item.status, "coming soon", item.id);
  }
  for (const flow of model.flows) {
    assert.equal(
      Boolean(flow.statusSubject),
      Boolean(flow.status),
      `${flow.id}: statusSubject`,
    );
  }
});

test("the text uses no em or en dash", () => {
  const text = fs.readFileSync(
    path.join(websiteRoot, "src/data/architecture.json"),
    "utf8",
  );
  assert.doesNotMatch(text, /[\u2013\u2014]/);
});

for (const flow of model.flows) {
  for (const phone of [true, false]) {
    test(`${flow.id} has a labelled route for each transfer at ${phone ? "phone" : "desktop"} width`, () => {
      const view = drawing(flow.id, phone);
      assert.equal(view.routes.length, flow.steps.length - 1);
      assert.equal(
        view.centers.length,
        flow.steps.filter((step) => step.target === undefined).length,
      );
      for (const [index, step] of flow.steps.entries()) {
        assert.ok(
          step.title && step.detail && Object.hasOwn(symbols, step.icon),
        );
        assert.equal(Boolean(step.inputs), Boolean(view.inputs?.[index]));
        if (step.target !== undefined) {
          assert.ok(step.target < index);
          assert.equal(step.node, flow.steps[step.target].node);
        }
        if (step.source !== undefined) {
          assert.ok(step.target !== undefined, "only a return has a source");
          assert.ok(step.source < index);
          assert.equal(flow.steps[step.source].target, undefined);
        }
        const [x, y] = view.centers[step.target ?? index];
        assert.ok(
          x >= view.halfWidth &&
            x + view.halfWidth <= view.width &&
            y >= 41 &&
            y + 41 <= view.height,
        );
        if (!index) continue;
        assert.ok(step.signal.trim());
        for (const [route] of [
          view.routes[index - 1],
          ...(view.inputs?.[index] ?? []),
        ]) {
          const [, axis, end] = route.match(/([HV])(\d+)$/);
          assert.equal(
            Math.abs(Number(end) - (axis === "H" ? x : y)),
            (axis === "H" ? view.halfWidth : 41) + 3,
            route,
          );
        }
      }
    });
  }
}
