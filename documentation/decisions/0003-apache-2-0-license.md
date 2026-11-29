# 0003. License the website under Apache 2.0

- Status: Accepted
- Date: 2026-10-15
- Source: Recorded (https://github.com/xila-project/website/pull/48, https://github.com/xila-project/core/pull/313)
- Crates: all
- Review trigger: the project license changes again

## Context

The website carried the General Public License (GPL) text until 2026-10-15. Core changed its license to Apache 2.0 in core pull request #313. The public repositories of the project had to match. The site, the code and the documentation are one project.

## Decision

Replace the website `LICENSE` with the Apache License 2.0 text from core pull request #313. Update the README, the About page and the footer links and labels. Pull request #48 records the change.

## Impact on the design priorities

- RAM: no impact.
- Flash memory: no impact.
- CPU time: no impact.
- Security and stability: one license across the project removes ambiguity for contributors and users who combine the site content with the code.
- Maintainability: the license text is copied from Core. Future license changes propagate from one place.

## Alternatives that were rejected

- Keeping the GPL license for the site alone: rejected to match Core.

## Consequences

The website code and content are under Apache 2.0 like the rest of the project.

## References

- `LICENSE`.
- https://github.com/xila-project/website/pull/48.
- https://github.com/xila-project/core/pull/313.
