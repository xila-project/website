/*
 * Desk icons of the packages in the catalog: the `icon_string` and the
 * `icon_color` of the shell shortcut that each package installs
 * (`executables/<name>/shortcuts/main.json` in xila-project/applications at
 * 5b9b64bd6853b00179a35b6db22176bb9793b6e0). The graphical shell draws the
 * same two characters on the same colour, so the catalog card shows the icon
 * that the desk shows after the installation.
 *
 * The registry does not publish the shortcut, so this table is copied by
 * hand. A package without a row gets a neutral icon with the first two
 * letters of the last part of its identifier.
 */
export interface PackageIcon {
  /** The characters of the icon (`icon_string`). */
  text: string;
  /** The background colour as `#RRGGBB` (`icon_color`). */
  color: string;
}

export const packageIcons: Record<string, PackageIcon> = {
  "dev.xila.calculator": { text: "Ca", color: "#9e9e9e" },
  "dev.xila.clock": { text: "Cl", color: "#62a0ea" },
  "dev.xila.dashboard": { text: "Da", color: "#ef5350" },
  "dev.xila.digits": { text: "09", color: "#7986cb" },
  "dev.xila.home-assistant": { text: "Ha", color: "#1885ed" },
  "dev.xila.pixel-painter": { text: "Pi", color: "#d177e6" },
  "dev.xila.serpent": { text: "Se", color: "#4caf50" },
  "dev.xila.shortcuts": { text: "Sc", color: "#a855f7" },
  "dev.xila.story-writer": { text: "St", color: "#ab47bc" },
  "dev.xila.synth": { text: "Sy", color: "#eaa157" },
  "dev.xila.text-editor": { text: "Te", color: "#6ac481" },
  "dev.xila.tile-merge": { text: "Tm", color: "#2aa69d" },
  "dev.xila.weather": { text: "We", color: "#38bdaf" },
};
