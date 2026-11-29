# 0007. Write every page in ASD-STE100 Simplified Technical English

- Status: Accepted
- Date: 2026-11-24
- Source: Recorded (https://github.com/xila-project/website/issues/121, https://github.com/xila-project/website/pull/123, https://github.com/xila-project/website/pull/127, https://github.com/xila-project/website/blob/main/AGENTS.md)
- Crates: all
- Review trigger: the style standard changes, or the site gains a second language

## Context

The documentation was rewritten from the code before the project adopted a controlled writing style. Many pages used long sentences, passive voice and em or en dashes. Those are hard to read and hard to translate.

## Decision

Published documentation is English only. It follows ASD-STE100 Simplified Technical English. The style has one idea per sentence and short active sentences. Procedural sentences have 20 words at most. Descriptive sentences have 25 words at most. It uses present tense, the same term for the same concept, spelled-out words and no unexplained abbreviations. It uses no em or en dashes. A hyphen or a comma replaces them. The rules live in the "Authoring rules" section of `AGENTS.md`. The page templates contain no dash characters that a copied page would inherit. A style pass over every page may change wording only, never facts. Code blocks, component tags, link targets, anchors and frontmatter keys stay byte-identical. Statements whose meaning cannot be confirmed from the code are listed for a content decision instead of being silently changed.

## Impact on the design priorities

- RAM: no runtime impact.
- Flash memory: shorter sentences reduce page size slightly. Not measured.
- CPU time: no impact.
- Security and stability: style-only passes keep facts intact. The pass cannot introduce errors. Unclear statements are flagged, not guessed.
- Maintainability: one style for every page and every contributor.

## Alternatives that were rejected

- Leaving the style to each author: rejected. The pages read inconsistently. Translation and paraphrase tools handle controlled English better.
- Rewriting facts during the style pass: rejected. Content changes need their own review against the code.

## Consequences

Every new page follows the style. Checks grep for em and en dashes in changed files.

## References

- AGENTS.md section "Authoring rules".
- https://github.com/xila-project/website/issues/121.
- https://github.com/xila-project/website/pull/123.
