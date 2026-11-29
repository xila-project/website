# 0007. Write every page in ASD-STE100 Simplified Technical English

- Status: Accepted
- Date: 2026-11-24
- Source: Recorded (https://github.com/xila-project/website/issues/121, https://github.com/xila-project/website/pull/123, https://github.com/xila-project/website/pull/127, https://github.com/xila-project/website/blob/main/AGENTS.md)
- Crates: all
- Review trigger: the style standard changes, or the site gains a second language

## Context

The documentation was rewritten from the code before the project adopted a controlled writing style. Many pages used long sentences, passive voice and em or en dashes, which are hard to read and hard to translate.

## Decision

Published documentation is English only and follows ASD-STE100 Simplified Technical English: one idea per sentence, short active sentences (procedural sentences 20 words at most, descriptive sentences 25 words at most), present tense, the same term for the same concept, spelled-out words, no unexplained abbreviations, and no em or en dashes (a hyphen or a comma instead). The rules live in the "Authoring rules" section of `AGENTS.md`, and the page templates contain no dash characters that a copied page would inherit. A style pass over every page is allowed to change wording only, never facts: code blocks, component tags, link targets, anchors and frontmatter keys stay byte-identical, and statements whose meaning cannot be confirmed from the code are listed for a content decision instead of being silently changed.

## Impact on the design priorities

- RAM: no runtime impact.
- Flash memory: shorter sentences reduce page size slightly. Not measured.
- CPU time: no impact.
- Security and stability: style-only passes keep facts intact, so the pass cannot introduce errors; unclear statements are flagged, not guessed.
- Maintainability: one style for every page and every contributor.

## Alternatives that were rejected

- Leaving the style to each author: rejected; the pages read inconsistently and translation/paraphrase tools handle controlled English better.
- Rewriting facts during the style pass: rejected; content changes need their own review against the code.

## Consequences

Every new page follows the style; CI-style checks grep for em and en dashes in changed files.

## References

- AGENTS.md section "Authoring rules"
- https://github.com/xila-project/website/issues/121
- https://github.com/xila-project/website/pull/123
