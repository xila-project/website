// The development release of Platforms that the pages describe (decision
// record 0073). src/data/board-release.json names its tag and its commit. The
// board manager pins its own copy of the release: move both pins together.

import pin from "../src/data/board-release.json" with { type: "json" };

const DEVELOPMENT_TAG = /^development-(\d{4}-\d{2}-\d{2})-[0-9a-f]{7,40}$/;

/** The ISO 8601 date in a development tag, or null for another tag. */
export function dateOfTag(tag) {
  return DEVELOPMENT_TAG.exec(tag)?.[1] ?? null;
}

export const BOARD_RELEASE = {
  ...pin,
  date: dateOfTag(pin.tag),
  page: `https://github.com/${pin.repository}/releases/tag/${pin.tag}`,
};
