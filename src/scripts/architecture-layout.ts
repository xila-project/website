/*
 * Positions of the layers and blocks of the architecture schematic (decision
 * record 0036). Each layer is a band. Its blocks fill rows of `columns`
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
  status?: "coming soon";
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
  status?: "coming soon";
  statusSubject?: string;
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

export type Point = [x: number, y: number];

/*
 * The corners of a trace from block `from` to block `to`, among all the
 * `boxes` of the layout. A trace never passes behind a block. Blocks that
 * are next to each other in one row join side to side. Other blocks of one
 * row join below the row. Otherwise the trace goes down from the upper
 * block, crosses each row between the two in a free column next to a block,
 * and turns in the space below a row, which holds no layer name.
 */
export function waypoints(
  from: Box,
  to: Box,
  gap: number,
  boxes: Box[],
): Point[] {
  if (Math.abs(from.y - to.y) < 1) {
    const [left, right] = from.x < to.x ? [from, to] : [to, from];
    const between = boxes.some(
      (box) =>
        Math.abs(box.y - from.y) < 1 && box.x > left.x && box.x < right.x,
    );
    if (!between) {
      const y = middle(from);
      return from === left
        ? [
            [from.x + from.width, y],
            [to.x, y],
          ]
        : [
            [from.x, y],
            [to.x + to.width, y],
          ];
    }
    const bottom = from.y + from.height;
    return [
      [centre(from), bottom],
      [centre(from), bottom + gap / 2],
      [centre(to), bottom + gap / 2],
      [centre(to), bottom],
    ];
  }

  const [upper, lower] = from.y < to.y ? [from, to] : [to, from];
  const rows = [
    ...new Set(
      boxes
        .filter((box) => box.y > upper.y + 1 && box.y < lower.y - 1)
        .map((box) => box.y),
    ),
  ].sort((a, b) => a - b);
  let x = centre(upper);
  let above = upper;
  const points: Point[] = [[x, upper.y + upper.height]];
  const turn = (next: number) => {
    if (Math.abs(next - x) < 0.1) return;
    const y = above.y + above.height + gap / 2;
    points.push([x, y], [next, y]);
    x = next;
  };
  for (const y of rows) {
    const row = boxes.filter((box) => box.y === y).sort((a, b) => a.x - b.x);
    turn(freeColumn(row, x, centre(lower), gap));
    above = row[0];
  }
  turn(centre(lower));
  points.push([x, lower.y]);
  return from === upper ? points : points.reverse();
}

// The x position nearest to the way from `x` to `goal` that crosses a row
// without touching its blocks.
function freeColumn(row: Box[], x: number, goal: number, gap: number) {
  const clear = gap / 2 - 0.2;
  if (
    row.every((box) => x <= box.x - clear || x >= box.x + box.width + clear)
  ) {
    return x;
  }
  const last = row[row.length - 1];
  const columns = [
    row[0].x - gap / 2,
    ...row
      .slice(1)
      .map((box, index) => (row[index].x + row[index].width + box.x) / 2),
    last.x + last.width + gap / 2,
  ].map(round);
  const cost = (column: number) =>
    Math.abs(column - x) + Math.abs(column - goal);
  return columns.sort(
    (a, b) => cost(a) - cost(b) || Math.abs(a - goal) - Math.abs(b - goal),
  )[0];
}

// The SVG path of a trace, with rounded corners.
export function route(from: Box, to: Box, gap: number, boxes: Box[]): string {
  const points = waypoints(from, to, gap, boxes);
  const line = ([x, y]: Point, [nextX, nextY]: Point) =>
    Math.abs(x - nextX) < 0.1 ? `V${round(nextY)}` : `H${round(nextX)}`;
  const towards = ([x, y]: Point, [nextX, nextY]: Point, by: number): Point => [
    x + Math.sign(nextX - x) * by,
    y + Math.sign(nextY - y) * by,
  ];
  const length = ([x, y]: Point, [nextX, nextY]: Point) =>
    Math.abs(nextX - x) + Math.abs(nextY - y);

  const path = [`M${round(points[0][0])} ${round(points[0][1])}`];
  let current = points[0];
  for (let index = 1; index < points.length - 1; index += 1) {
    const corner = points[index];
    const next = points[index + 1];
    const radius = Math.min(
      6,
      gap / 2,
      length(points[index - 1], corner) / 2,
      length(corner, next) / 2,
    );
    const entry = towards(corner, points[index - 1], radius);
    const exit = towards(corner, next, radius);
    path.push(
      line(current, entry),
      `Q${round(corner[0])} ${round(corner[1])} ${round(exit[0])} ${round(exit[1])}`,
    );
    current = exit;
  }
  path.push(line(current, points[points.length - 1]));
  return path.join("");
}

function centre(box: Box) {
  return round(box.x + box.width / 2);
}

function middle(box: Box) {
  return round(box.y + box.height / 2);
}
