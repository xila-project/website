# 0003. Organize the documentation with Diátaxis and write it from the code

- Status: Accepted
- Date: 2026-11-17
- Source: Recorded (https://github.com/xila-project/website/pull/95, https://github.com/xila-project/website/blob/main/AGENTS.md, https://github.com/xila-project/website/blob/main/docs/templates/README.md)
- Crates: all
- Review trigger: a new reader need appears, or the templates change

## Context

Documentation written from memory drifts from the code: pull request #95 corrected device paths, repository edges and API claims that no longer matched the sources. Readers also could not tell a tutorial from a reference page.

## Decision

Every substantive page is classified by the Diátaxis model by reader need: `src/tutorials/` (learn through a guided first experience), `src/how-to/` (complete a specific task), `src/reference/` (look up an exact fact), `src/explanation/` (understand a concept or design). Substantive pages carry the matching `docType` value and a one-sentence `description` in frontmatter; section index pages may omit `docType`. Each Diátaxis type follows a fixed section order, and the authoring templates in `docs/templates/` are the starting point for a new page. Pages are written from the current code of the five Xila repositories, and `HostReference`, `GuestReference` and `CodeReference` link API items and source files instead of copying them. One primary reader need per page; mixed content is split and linked.

## Impact on the design priorities

- RAM: no runtime impact.
- Flash memory: no impact.
- CPU time: the build validates every link and source path (record 0001).
- Security and stability: claims come from the code, and the CI check fails when they drift again.
- Maintainability: one template per reader need; navigation changes stay in `astro.config.mjs`.

## Alternatives that were rejected

- Free-form pages without a model: rejected because readers could not find their path and reviewers could not judge a page's goal.
- Duplicating API details in prose: rejected; the components link to the built rustdoc and source files so the text cannot go stale.

## Consequences

New pages start from a template and get a `docType`; moving a page updates the section index, the sidebar and incoming links.

## References

- `docs/templates/`
- AGENTS.md section "Documentation model"
- https://github.com/xila-project/website/pull/95
