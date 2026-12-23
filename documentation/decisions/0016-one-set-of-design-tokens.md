# 0016. Style every component with one set of design tokens

- Status: Superseded by 0023
- Date: 2026-12-07
- Source: Recorded (https://github.com/xila-project/website/issues/208)
- Crates: all
- Review trigger: an update of `starlight-theme-black` changes its colour variables, its `--radius`, its tab styles or its control weight, or the site stops using the theme

## Context

The site uses the palette and the layout of `starlight-theme-black`. The local components and `src/styles/xila.css` added their own colours, radii, type sizes, label styles and hover backgrounds. The audit of issue #208 found four card styles, two tab styles on one page, eleven radius expressions for six values, three label styles, two hover tints and Starlight colours with a blue tint that the theme does not map. Muted text failed WCAG AA on the muted surfaces of the light theme (4.35:1).

## Decision

`src/styles/xila.css` defines the tokens and every component uses them:

- Colours: the theme variables only, plus `--xila-hover` for the hover and current-item background of every control. `--sl-color-white` and `--sl-color-black` map to `--foreground` and `--background`. In the light theme, `--muted-foreground` is a mix of the theme's `--gray-4` and `--gray-3` that reaches 5.2:1 on the muted surfaces.
- Radii: `--xila-radius-small` for chips, keys and badges, `--xila-radius-control` for buttons, inputs and items, the theme's `--radius` for menus and frames, and `--xila-radius-large` for cards, panels, code blocks and asides.
- Spacing: multiples of the theme's `--spacing` (0.25rem), with 0.125rem half steps for tight insets.
- Type: use Starlight's `--sl-text-*` tokens wherever the scale has a matching size. The shared label rule sets the label style of record 0031. Keyboard hints and two package catalog rules use values outside the scale. Headings and titles use the brand heading weight 600.
- Cards: one style for Starlight cards, icon link cards and the "Next steps" lists. The package cards keep a border, because they hold a filled command box.
- Tabs: every tab group uses the underlined tabs. The theme uses a filled variant when a tab panel contains a direct code block. On this site, each of those groups also contains text.

## Impact on the design priorities

- RAM, flash memory, CPU time: no effect on the devices. On the site, the shared stylesheet grew by 282 bytes before compression and 313 bytes after gzip. The package catalog stylesheet shrank by 173 bytes before compression and 59 bytes after gzip.
- Security and stability: no effect.
- Maintainability: one place for the values. Issue #175 lists the tab, card, aside and table of contents markup and theme variables used by the overrides. Issue #117 tracks the header dependencies.

## Alternatives that were rejected

- Keeping the values in each component: rejected. The pages look like several design systems.
- Copying the theme into the repository: rejected. Much more CSS, and no fixes from the theme.
- Using the filled tab panel for every group: rejected. It needs a copy of the theme rules, and long procedures inside a filled panel get a lighter text colour than the rest of the page.
- Changing the control weight 500 to the brand text weight 400: rejected for now. It needs an override of every theme control.

## Consequences

A new component uses the tokens and the `.xila-label` rule instead of new values. The theme checksum test flags changes to `base.css`. Check the tab groups on `/`, `/how-to/install-on-a-board/` and `/how-to/control-gpio-pins/`, along with the other overrides listed in issue #175, before accepting a new checksum. The mobile menu of the theme keeps its own sentence-case section labels.

## References

- `src/styles/xila.css`, `src/components/`.
- https://github.com/xila-project/website/issues/208.
- https://github.com/xila-project/website/issues/175.
- https://github.com/xila-project/brand/blob/main/source/identity.json.
