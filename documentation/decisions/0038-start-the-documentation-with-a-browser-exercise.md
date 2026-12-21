# 0038. Start the documentation with a browser exercise

- Status: Proposed. The entry paths are changed by 0048.
- Date: 2026-12-20
- Source: [Website issue 308](https://github.com/xila-project/website/issues/308)
- Crates: none
- Review trigger: the browser image changes its executable paths or desktop shortcuts, or a template changes its build tasks

## Context

The documentation entry page listed three tutorials twice. Readers had to find the board guide farther down the page. The native tutorial starts Xila on Linux. It does not show how to build a native application.

## Decision

Give the browser, board, WebAssembly and native application paths a direct link each. Keep shell commands, hardware support, Rust APIs and architecture beside these links. Keep the four documentation sections and the existing page fragments.

Open the browser demonstration in a separate tab so the reader can return to copy each command. Use System activity because the browser image includes it and the result changes as the reader watches. Keep Calculator as a separate tutorial for readers who want to use the desktop.

In the first application tutorial, run the reader's compiled WebAssembly module in the browser before packaging it. The count and reset buttons show how two controls share one guest event loop. Keep the native runtime steps for testing installation with the reader's public key because the browser upload requires a registry entry for a package. Show the catalog with the tutorial data so readers can trace the listing back to the files they publish.

Give native applications a build guide with Rust and C tabs. Both templates check the executable against their pinned loader requirements. The check is the end of the guide because running the executable also requires a compatible host with a native loader.

## Alternatives

- A list of documentation types makes a new reader choose a type before a task.
- A single application link hides the difference between a WebAssembly guest and a trusted native executable.
- An embedded runtime on the entry page would download the system for readers who only need a reference.

## Consequences

The entry page uses static links and inline illustrations. It loads no runtime until the reader opens the demonstration. The native guide links to the template requirements and the hardware reference so it does not duplicate target support tables.
