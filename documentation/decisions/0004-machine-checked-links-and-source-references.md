# 0004. Machine-check documentation links and source references

- Status: Accepted
- Date: 2026-10-28
- Source: Recorded (https://github.com/xila-project/website/pull/73, https://github.com/xila-project/website/blob/main/scripts/check-docs.mjs, https://github.com/xila-project/website/blob/main/AGENTS.md)
- Crates: all
- Review trigger: a sixth source repository joins the check list

## Context

The documentation names commands, paths and application programming interface (API) items of Core, Applications, Platforms, package_manager and the registry. A page that drifts from the code misleads readers. Manual review does not catch every broken link.

## Decision

`scripts/check-docs.mjs` validates every built page. The checks cover required `docType` values by Diátaxis directory. They cover non-empty `description` frontmatter on substantive pages. They cover every rendered internal link and anchor. They cover every `CodeReference` source path. The source paths are checked against dedicated checkouts of the five source repositories. The checkouts live in `.reference-checkouts/`. They are fetched shallow, from `main` only, with no persistent credentials. Pull request continuous integration (CI) runs the check in strict mode (`XILA_STRICT_SOURCE_REFERENCES=1`). An unavailable checkout or a missing referenced file then fails CI. Locally, missing sibling checkouts are skipped and the limitation is reported. Contributors can then build the site standalone. The same repository registry generates the source links and the validation list. The two never drift. `npm run check` runs the reference tests, Prettier, the production build and this validator. The Pages deployment runs the same check before publishing.

## Impact on the design priorities

- RAM: no runtime impact. Build-time only.
- Flash memory: no impact on the site payload.
- CPU time: the validator walks the built pages once per CI run.
- Security and stability: broken links and stale source paths fail the build instead of reaching readers.
- Maintainability: one checker for links, anchors and source paths. Strict in CI, optional locally.

## Alternatives that were rejected

- Checking links by hand during review: rejected. The site had hundreds of links. Broken ones reached production. Issue #129 found 5 broken API links.
- Trusting the rendered site without checks: rejected for the same reason.

## Consequences

Every new page must pass the validator. A Core rename must update the `CodeReference` paths in the same change. CI fails otherwise.

## References

- `scripts/check-docs.mjs`, `scripts/source-checkouts.mjs`.
- AGENTS.md sections "Sources of truth" and "Required validation".
- https://github.com/xila-project/website/pull/73.
