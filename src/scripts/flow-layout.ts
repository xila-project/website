// Coordinates are in the SVG view box. Each route ends at the destination
// of one step. Separate rails carry signed inputs and returned values.
// A vertical label is turned by a quarter, to fit a narrow channel.

// Arrow label outline in SVG units. The tests include half this width on
// each side of the glyphs.
export const labelStrokeWidth = 7;

type Point = [number, number];
type Route = [path: string, labelX: number, labelY: number, vertical?: boolean];
interface Drawing {
  height: number;
  centers: Point[];
  routes: Route[];
  inputs?: Record<number, Route[]>;
}

const installation: Drawing = {
  height: 502,
  centers: [
    [120, 112],
    [458, 112],
    [796, 112],
    [120, 272],
    [458, 272],
    [796, 272],
    [796, 432],
    [458, 432],
    [120, 432],
  ],
  routes: [
    ["M216 112H359", 288, 98],
    ["M554 112H697", 626, 98],
    ["M758 153V182Q758 192 748 192H130Q120 192 120 202V228", 390, 182],
    ["M216 272H359", 288, 258],
    ["M554 272H697", 626, 258],
    ["M796 313V388", 728, 356],
    ["M700 432H557", 628, 418],
    ["M362 432H219", 290, 418],
  ],
  inputs: {
    2: [["M120 71V44Q120 34 130 34H786Q796 34 796 44V68", 458, 23]],
    5: [["M831 153V228", 831, 192]],
  },
};

const system: Drawing = {
  height: 440,
  centers: [
    [120, 120],
    [458, 120],
    [796, 120],
    [796, 330],
    [458, 330],
    [120, 330],
  ],
  routes: [
    ["M216 120H359", 288, 106],
    ["M554 120H697", 626, 106],
    ["M796 161V286", 796, 226],
    ["M700 330H557", 628, 316],
    ["M362 330H219", 290, 316],
  ],
};

const phoneInstallation: Drawing = {
  height: 648,
  centers: [
    [99, 64],
    [99, 199],
    [99, 334],
    [99, 469],
    [184, 600],
    [269, 469],
    [269, 334],
    [269, 199],
    [269, 64],
  ],
  routes: [
    ["M99 105V155", 99, 131],
    ["M99 240V290", 99, 266],
    ["M99 375V425", 99, 401],
    ["M99 510V528Q99 538 109 538H134Q144 538 144 548V556", 96, 535],
    ["M224 559V548Q224 538 234 538H259Q269 538 269 528V513", 269, 535],
    ["M269 428V378", 274, 401],
    ["M269 293V243", 269, 266],
    ["M269 158V108", 269, 131],
  ],
  inputs: {
    2: [["M27 64H20Q11 64 11 73V325Q11 334 20 334H24", 11, 199, true]],
    5: [["M171 334H184V469H194", 184, 401, true]],
  },
};

const phoneSystem: Drawing = {
  height: 450,
  centers: [
    [99, 57],
    [99, 196],
    [99, 335],
    [269, 335],
    [269, 196],
    [269, 57],
  ],
  routes: [
    ["M99 98V152", 99, 126],
    ["M99 237V291", 99, 265],
    ["M99 376V405Q99 415 109 415H259Q269 415 269 405V379", 184, 415],
    ["M269 294V240", 269, 265],
    ["M269 155V101", 269, 126],
  ],
};

const refusal: Drawing = {
  height: 190,
  centers: system.centers.slice(0, 3),
  routes: [
    ...system.routes.slice(0, 2),
    ["M796 79V44Q796 34 786 34H130Q120 34 120 44V76", 458, 22],
  ],
};

const phoneRefusal: Drawing = {
  height: 390,
  centers: [
    [184, 57],
    [184, 196],
    [184, 335],
  ],
  routes: [
    ["M184 98V152", 184, 126],
    ["M184 237V291", 184, 265],
    ["M112 335H64Q54 335 54 325V67Q54 57 64 57H109", 54, 196, true],
  ],
};

export function drawing(flow: string, phone: boolean) {
  const dimensions = {
    width: phone ? 368 : 916,
    halfWidth: phone ? 72 : 96,
    labelSize: phone ? 17 : 15,
  };
  if (flow === "refused-access")
    return {
      ...(phone ? phoneRefusal : refusal),
      ...dimensions,
    };
  const shape =
    flow === "install"
      ? phone
        ? phoneInstallation
        : installation
      : phone
        ? phoneSystem
        : system;
  const returns: Route[] = phone
    ? [
        ["M197 196H184V335H174", 184, 266, true],
        ["M27 335H11V57H24", 11, 196, true],
      ]
    : [
        [
          "M458 289V235Q458 225 468 225H648Q658 225 658 215V167Q658 147 678 147H697",
          553,
          212,
        ],
        ["M796 79V44Q796 34 786 34H130Q120 34 120 44V76", 458, 22],
      ];
  return {
    ...shape,
    ...dimensions,
    routes:
      flow === "system-call" ? [...shape.routes, ...returns] : shape.routes,
  };
}

export const symbols: Record<string, string> = {
  registry:
    "M3 5a9 3 0 1 0 18 0a9 3 0 1 0-18 0v14a9 3 0 0 0 18 0V5M3 12a9 3 0 0 0 18 0",
  key: "M14 13a6 6 0 1 0-4-4L2 17v5h5v-3h3v-3zM16 7h1",
  download: "M12 2v13m-5-5 5 5 5-5M3 16v5h18v-5",
  archive: "M2 7 12 2l10 5v10l-10 5-10-5zM2 7l10 5 10-5M12 12v10M7 4.5l10 5v4",
  folder: "M2 5h8l2 3h10v12H2zM2 11h20",
  shortcut: "M3 20v-3q0-9 10-9h7m-6-6 6 6-6 6",
  screen: "M2 3h20v15H2zM9 21h6M6 14v-3m4 3V7m4 7V9m4 5V6",
  chip: "M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3",
  code: "M7 7l-5 5 5 5m10-10 5 5-5 5M14 3l-4 18",
  kernel: "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  runtime: "M3 3h18v18H3zM10 8l6 4-6 4z",
  wave: "M1 18h6V6h10v12h6",
};
