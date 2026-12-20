# 0027. Play the boot animation of Xila on the home page

- Status: Superseded in part by [0033](0033-lead-with-the-application-workflow.md)
- Date: 2026-12-15
- Source: Recorded (https://github.com/xila-project/website/issues/263)
- Crates: none
- Review trigger: Core changes the `timeline` module of `libraries/bootsplash`, the brand repository changes the symbol, or the site adds another animation

## Context

The graphical boards show a boot animation of the Xila symbol (Core decision records 0315 and 0320). The maintainer asked to reuse it on the site, first in the hero of the home page, with the official drawing and the same timing. The site must also respect reduced motion, and an introduction on every page load slows a visitor who comes back.

## Decision

- `src/components/XilaSymbol.astro` draws the white symbol inline, with the paths, the path order and the transform of `assets/symbol/xila-symbol-white.svg` in the brand repository (commit `11911cf`). The arms are not rotated, stretched or recoloured.
- `src/scripts/bootsplash.ts` ports the `timeline` module of `libraries/bootsplash/src/lib.rs` (Core commit `04a17eca`) with the same constants and the same integer arithmetic: the centre square fades in over 240 ms; the arms start at 150 ms in clockwise steps of 100 ms and move in over 450 ms with a cubic ease-out from one fifth of the symbol size; from 900 ms each arm makes one pulse of 800 ms, every 400 ms, out by one twentieth of the size, down to an opacity of 180/255. Core repeats the pulses until the boot ends. The web port stops after the pulse of the last arm, at 2,900 ms. The script uses `requestAnimationFrame` and no animation library.
- The animation covers the desk capture in the hero, in the `overlay` slot of the `Screen` component. Two copper traces of the hero light up while it plays. At the end, the desk shows.
- It plays once per browser session: an inline script before the captures reads and sets the `xila-bootsplash` key of `sessionStorage`. It does not play when storage is unavailable, under reduced motion, or in Datasheet mode (record 0028). The "Replay boot animation" button plays it again and becomes "Skip boot animation" while it plays. A click or the focus on a tab or a capture stops it.
- If the page script does not start within 4 seconds, the inline script removes the cover, so the desk is never hidden for good.
- Every other motion of the home page is short and optional: the milestone line (record 0026), the arrows of the actions and the Datasheet switch. Under reduced motion no animation runs, the replay and pause buttons are hidden, and every milestone shows.

## Impact on the design priorities

- RAM, flash memory, CPU time: no impact on the devices. In the browser, the animation sets five attributes per frame for at most 2.9 seconds.
- Page weight: the symbol adds about 1.5 KiB of inline SVG, and the scripts of the first screen about 3 KiB before compression.
- Security and stability: no external code.
- Maintainability: one file holds the port. A change of the Core timeline needs the same change here.

## Alternatives that were rejected

- An animation on every page load, as in the prototype: rejected by the maintainer.
- A CSS keyframe animation: rejected. It cannot reproduce the integer arithmetic of Core, and the arm travel depends on the drawn size.
- A video or an animated image: rejected. It is larger and cannot follow the theme or reduced motion.

## References

- `src/components/XilaSymbol.astro`, `src/scripts/bootsplash.ts`, `src/scripts/home-hero.ts`, `src/components/home/HomeHero.astro`, `src/components/Screen.astro`.
- https://github.com/xila-project/core/blob/04a17ecae8a874ad6b6b8ab6cfe6c7ecef97312f/libraries/bootsplash/src/lib.rs.
- https://github.com/xila-project/brand/blob/11911cf2850041f93cb17cd470ff6d2fbe99af22/assets/symbol/xila-symbol-white.svg.
- https://github.com/xila-project/media/blob/main/docs/bootsplash.md, the earlier web reference port.
