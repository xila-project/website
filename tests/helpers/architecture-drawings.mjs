import fs from "node:fs";

import { drawing } from "../../src/scripts/flow-layout.ts";

export const model = JSON.parse(
  fs.readFileSync(
    new URL("../../src/data/architecture.json", import.meta.url),
    "utf8",
  ),
);

/** Every flow at the desktop width and at the phone width. */
export const drawings = model.flows.flatMap((flow) =>
  [false, true].map((phone) => ({
    flow,
    phone,
    view: drawing(flow.id, phone),
    name: `${flow.id} at ${phone ? "phone" : "desktop"} width`,
  })),
);

/**
 * The routes of a drawing, with their step. A route of `index` carries the
 * transfer of step `index`. An input route is a second route of the same step.
 */
export function transfers({ flow, view }) {
  return view.routes.flatMap((primary, position) => {
    const index = position + 1;
    const step = flow.steps[index];
    const inputs = view.inputs?.[index] ?? [];
    return [primary, ...inputs].map(([path, x, y, vertical], extra) => ({
      index,
      step,
      path,
      input: extra > 0,
      label: {
        x,
        y,
        vertical: Boolean(vertical),
        text: extra && step.inputs ? step.inputs.join(" + ") : step.signal,
      },
    }));
  });
}
