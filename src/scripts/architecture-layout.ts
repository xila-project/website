/*
 * Positions of the layers and blocks of the architecture schematic (decision
 * record 0033). Each layer is a band. Its blocks fill rows of `columns`
 * cells, centred in the band. The component draws a wide and a narrow
 * layout from the same model and a container query shows one of them.
 */

export interface Layer {
  id: string;
  label: string;
  description: string;
}

export interface Feature {
  name: string;
  package: string;
}

export interface Node {
  id: string;
  label: string;
  layer: string;
  repository?: string;
  path?: string;
  documentation?: string;
  feature?: Feature;
  description: string;
}

export interface Step {
  node: string;
  text: string;
}

export interface Flow {
  id: string;
  label: string;
  description: string;
  steps: Step[];
}

export interface Model {
  checked: { date: string; revisions: Record<string, string> };
  layers: Layer[];
  nodes: Node[];
  edges: { from: string; to: string }[];
  flows: Flow[];
}

export interface LayoutOptions {
  width: number;
  columns: number;
  margin: number;
  gap: number;
  nodeHeight: number;
  labelHeight: number;
  bandGap: number;
  bandPadding: number;
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Layout {
  width: number;
  height: number;
  bands: (Box & { layer: Layer })[];
  nodes: (Box & { node: Node })[];
}

export const WIDE: LayoutOptions = {
  width: 800,
  columns: 5,
  margin: 0,
  gap: 10,
  nodeHeight: 40,
  labelHeight: 26,
  bandGap: 8,
  bandPadding: 10,
};

export const NARROW: LayoutOptions = {
  width: 320,
  columns: 2,
  margin: 0,
  gap: 8,
  nodeHeight: 52,
  labelHeight: 26,
  bandGap: 8,
  bandPadding: 8,
};

export function layout(model: Model, options: LayoutOptions): Layout {
  const { width, columns, margin, gap, nodeHeight, labelHeight } = options;
  const { bandGap, bandPadding } = options;
  const bandWidth = width - 2 * margin;
  const inner = bandWidth - 2 * bandPadding;
  const nodeWidth = (inner - (columns - 1) * gap) / columns;
  const bands: Layout["bands"] = [];
  const nodes: Layout["nodes"] = [];
  let y = margin;

  for (const layer of model.layers) {
    const members = model.nodes.filter((node) => node.layer === layer.id);
    const rows = Math.ceil(members.length / columns);
    const height =
      labelHeight + rows * nodeHeight + (rows - 1) * gap + bandPadding;
    bands.push({ layer, x: margin, y, width: bandWidth, height });

    members.forEach((node, index) => {
      const row = Math.floor(index / columns);
      const inRow = Math.min(columns, members.length - row * columns);
      const rowWidth = inRow * nodeWidth + (inRow - 1) * gap;
      const start = margin + bandPadding + (inner - rowWidth) / 2;
      nodes.push({
        node,
        x: round(start + (index % columns) * (nodeWidth + gap)),
        y: round(y + labelHeight + row * (nodeHeight + gap)),
        width: round(nodeWidth),
        height: nodeHeight,
      });
    });
    y += height + bandGap;
  }

  return { width, height: y - bandGap + margin, bands, nodes };
}

function round(value: number) {
  return Math.round(value * 10) / 10;
}

/*
 * The SVG path of a trace from block `from` to block `to`. Blocks in one row
 * join side to side. Otherwise the trace leaves the edge that faces the
 * target, runs along the gap next to the row of `from`, and enters the
 * target from above or below. Corners are rounded.
 */
export function route(from: Box, to: Box, gap: number): string {
  const centre = (box: Box) => box.x + box.width / 2;
  const middle = (box: Box) => box.y + box.height / 2;
  if (Math.abs(from.y - to.y) < 1) {
    const forward = to.x > from.x;
    const y = middle(from);
    const start = forward ? from.x + from.width : from.x;
    const end = forward ? to.x : to.x + to.width;
    return `M${start} ${y}H${end}`;
  }
  const down = to.y > from.y;
  const startY = down ? from.y + from.height : from.y;
  const endY = down ? to.y : to.y + to.height;
  const turnY = down ? startY + gap / 2 : startY - gap / 2;
  const x1 = centre(from);
  const x2 = centre(to);
  if (Math.abs(x1 - x2) < 1) return `M${x1} ${startY}V${endY}`;
  const radius = Math.min(6, gap / 2, Math.abs(x2 - x1) / 2);
  const sx = Math.sign(x2 - x1);
  const sy = down ? 1 : -1;
  return [
    `M${x1} ${startY}`,
    `V${turnY - sy * radius}`,
    `Q${x1} ${turnY} ${x1 + sx * radius} ${turnY}`,
    `H${x2 - sx * radius}`,
    `Q${x2} ${turnY} ${x2} ${turnY + sy * radius}`,
    `V${endY}`,
  ].join("");
}
