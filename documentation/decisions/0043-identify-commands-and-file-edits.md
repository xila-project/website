# 0043. Identify commands and file edits in code blocks

- Status: Proposed
- Date: 2026-12-20
- Source: Recorded (https://github.com/xila-project/website/issues/328)
- Crates: `@astrojs/starlight`, `@expressive-code/plugin-line-numbers`
- Review trigger: a theme update changes the frames or a page exceeds the limit in [0032](0032-limit-the-page-weight-to-256-kibibytes.md)

## Context

A reader can run a command on the host, in Xila or in the browser. A command and its output in one block put both on the clipboard.

## Decision

Use Expressive Code at build time. Keep the colours and type of [0031](0031-restyle-the-documentation-after-signal-paths.md). Wrap long lines on screen. Keep the original line breaks on the clipboard.

- Use `sh` for host commands. The frame says **Host terminal**. Use `sh title="Xila shell"` for commands in Xila and `javascript frame="terminal" title="Browser console"` for the browser.
- Put sample output in a separate `text title="Output"` block. Use `text` for command syntax with placeholders.
- Name the file when the page identifies it. For example, use `toml title="Cargo.toml" ins={1-2}` to mark two lines to add or replace. Use `del` only when the example shows lines to remove. Keep the markers out of the source.
- Add `showLineNumbers` only to source listings with at least ten lines. The gutter helps readers locate lines in longer examples. It takes space from short examples on narrow screens.

## Consequences

The site uses the existing copy button. It loads no editor. The build has no effect on device memory or execution time.

On 20 December 2026, two builds based on `d25c155` compared the same frames with and without line numbers. The plugin added 77 bytes to the compressed stylesheet. The graphics reference page grew by 149 bytes in total for its 12-line Rust example. This fits the 256 KiB budget.
