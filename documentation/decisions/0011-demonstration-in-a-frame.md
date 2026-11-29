# 0011. Show the browser demonstration in a frame of the site

- Status: Accepted
- Date: 2026-11-24
- Source: Recorded (https://github.com/xila-project/website/issues/122, https://github.com/xila-project/website/pull/128)
- Crates: all
- Review trigger: a browser partitions the frame storage, or phones gain a keyboard

## Context

The header entry "Demonstration" opened `platforms.xila.dev` in the same tab. That site is a separate application deployed by the platforms repository; it has no link back, so a visitor who opened the demonstration left the documentation.

## Decision

`/demonstration/` shows the site header, a language choice, an "Open in full screen" link and the demonstration in an `iframe` that fills the rest of the viewport. Platforms keeps deploying the demonstration, so the website does not rebuild when the demonstration changes. The frame has no `allow` attribute and no `sandbox` attribute, because a sandbox without `allow-same-origin` blocks the Origin Private File System. Browser checks found no problem with storage, keyboard, pointer or performance (boot 2.4 s framed against 2.2 s at top level; the frame shares the same-site storage, Web Locks and events with a top-level tab). To leave the frame with the keyboard, the user presses Tab and follows the "Back to the site header" link; a hint is shown while the focus is in the frame. On a narrow touch screen the page shows a note and the full screen link instead of the frame, because the demonstration has no on-screen keyboard.

## Impact on the design priorities

- RAM: one frame; measured boot time equals the top-level time.
- Flash memory: no duplication of the demonstration on this site.
- CPU time: no measurable difference.
- Security and stability: the frame needs no cross-origin isolation (no `SharedArrayBuffer`); storage partitioning was verified to be shared for the same site and blocked cross-site.
- Maintainability: one page; the demonstration stays owned by the platforms repository.

## Alternatives that were rejected

- Serving the platforms build from `xila.dev`: rejected; every platforms change would need a website deployment, the artifact is large, and the two repositories become coupled. It stays the fallback if a browser is found that partitions the storage of the frame.
- Only adding a link back to `xila.dev` in the platforms page: rejected; the visitor still loses the site header.

## Consequences

The header "Demonstration" entry links to `/demonstration/`; the phone limitation is tracked in the platforms repository.

## References

- `src/content/docs/demonstration/` page and `src/components/`
- https://github.com/xila-project/website/issues/122
