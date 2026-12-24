# 0048. Offer three get started paths on the documentation start page

- Status: Proposed. Changes the entry paths of 0038. 0064 shortens the cards and adds the evaluation above them.
- Date: 2026-12-21
- Source: [Website issue 308](https://github.com/xila-project/website/issues/308) and [pull request 352](https://github.com/xila-project/website/pull/352)
- Crates: none
- Review trigger: a new way to run Xila without a board, a board flasher for every supported board, or a second recommended application language

## Context

A visitor who arrives on the site wants a working result with the fewest steps. The home page button **Get started** opened the first application tutorial. A visitor without a Linux computer, or without interest in applications, had to find the other paths. The documentation start page already listed four paths, but each card gave only a title and one link. The cards did not say who each path is for or what the reader needs before starting.

## Decision

Keep one list of paths: the `first-experience` navigation at the top of the documentation start page. Do not add a separate get started page.

Show three paths, in order of effort:

1. Try Xila in the browser. The primary action opens the browser version in a new tab. The secondary links go to the steps on the same page (log in, open the terminal) and to the Calculator tutorial.
2. Put Xila on a board. The primary action opens the board flasher. The secondary links go to the steps after flashing, to the command-line build and to the hardware reference.
3. Write an application. The primary action opens the first application tutorial. The secondary links go to the language choice, to the native application guide and to the package submission guide.

Each path lists the requirements for its primary action under **To start**. Put different requirements beside the relevant secondary link. The paths do not repeat steps: the linked pages hold them. The paths give no time to the first result, because no linked page states one.

Point **Get started** on the home page, on Why Xila and in the footer to the documentation start page.

## Alternatives

- A new get started page adds a second list beside the documentation start page. The two lists can disagree.
- The home page section of record 0026 showed six routes with their steps. It repeated procedures that the documentation holds, and record 0034 removed it from the home page.
- A fourth card for native applications splits the application path in two before the reader chooses a language. The application path links the native guide instead, so the difference between a WebAssembly guest and a native executable stays one selection away.

## Impact on the design priorities

The website changes no board memory, flash or processor limits. The paths are static links and inline drawings. They load no script.

## Consequences

When a linked page changes its requirements or its headings, update the path text and the fragments. `npm run docs:validate` checks the fragments.
