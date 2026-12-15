# 0021. Limit documentation prose width

- Status: Accepted
- Date: 2026-12-15
- Source: Recorded (https://github.com/xila-project/website/issues/241)
- Crates: none
- Review trigger: a change to the body typeface or content width

## Context

At a viewport width of 1440 pixels, the 784-pixel content column can fit about 94 characters of prose on one line. Tables, commands and diagrams need the wider column.

## Decision

Limit top-level paragraphs and prose lists to `72ch`. Keep the `52rem` content column. Lists with code blocks, tables or diagrams keep the column width and limit their paragraph widths. Asides, tab groups and cards use the content column.

## Impact on the design priorities

- RAM, flash memory and CPU time: no effect on devices. The site uses a stylesheet rule.
- Security and stability: no effect.
- Maintainability: one stylesheet rule sets the prose width.

## Alternatives that were rejected

A narrower content column would also reduce the space for reference tables, commands and diagrams.

## Consequences

On narrow screens, the viewport limits the width before the prose limit applies.

## References

- `src/styles/xila.css`.
- https://github.com/xila-project/website/issues/241.
