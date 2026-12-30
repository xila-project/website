---
title: "About Xila"
description: "Find the Xila source repositories, community channels, and open-source licenses."
---

Xila is an open-source operating system for microcontrollers, written in Rust. It also runs on desktop Linux and in a web browser, for development and evaluation.

## Project status

Xila is before version 1.0 and has no stable release. It is an independent open-source project, as the [legal notice](/legal-notice/) states. It has one maintainer. The Apache License 2.0 permits use in commercial products.

Contact the project at [contact@xila.dev](mailto:contact@xila.dev). Do not report a vulnerability in a public issue: the [security page](/explanation/security/) gives the private channels, what Xila verifies and what it does not protect.

## Versions and releases

Platforms publishes [development releases](https://github.com/xila-project/platforms/releases) with board images and the SHA-256 digest of each image. The notes of a development release name its commit. They do not list the changes.

Core, Platforms and Tools share one version, now 0.1.0. Before 1.0, a change that breaks compatibility raises the minor version, and another change raises the patch version. Each WebAssembly application and the package manager have their own versions.

The [security page](/explanation/security/#report-a-vulnerability) says which releases get security fixes.

## Repositories

The project is developed on GitHub under the [Xila Project organization](https://github.com/xila-project):

- [Core](https://github.com/xila-project/core): portable operating system subsystems, virtual file system (VFS), and kernel libraries.
- [Applications](https://github.com/xila-project/applications): user applications, shell executables, and WebAssembly guest runtime bindings.
- [Platforms](https://github.com/xila-project/platforms): hardware drivers, runtime assemblies for native and browser targets, seed images, and board examples.
- [Package manager](https://github.com/xila-project/package_manager): application package format, signing, and verification tools.
- [Registry](https://github.com/xila-project/registry): signed package release metadata.
- [Tools](https://github.com/xila-project/tools): the `xila` command line for image building and packaging.
- [Workspace](https://github.com/xila-project/workspace): the repositories pinned as Git submodules, with shared continuous integration.
- [Website](https://github.com/xila-project/website): documentation and site source.
- Application templates, to start a new application:
  - Rust: [WebAssembly Rust](https://github.com/xila-project/wasm_application_template) and [native Rust](https://github.com/xila-project/native_rust_application_template).
  - C and C++: [WebAssembly C and C++](https://github.com/xila-project/wasm_c_application_template) and [native C and C++](https://github.com/xila-project/native_c_application_template).
  - Zig: [WebAssembly Zig](https://github.com/xila-project/wasm_zig_application_template) and [native Zig](https://github.com/xila-project/native_zig_application_template).
- [Package action](https://github.com/xila-project/package-action): the GitHub Action that builds and signs packages.

Each repository records its design decisions as decision records in its `documentation/decisions/` directory, for example [Core](https://github.com/xila-project/core/tree/main/documentation/decisions), [Platforms](https://github.com/xila-project/platforms/tree/main/documentation/decisions) and [this website](https://github.com/xila-project/website/tree/main/documentation/decisions).

## Community

Discussions and development coordination take place in the Matrix room:

- [Matrix](https://matrix.to/#/#xila:anneraud.fr): `#xila:anneraud.fr`

## Visual identity

The Xila logo was designed by [Martin Legand](https://www.behance.net/martinlegand).

The Apache License 2.0 gives no right to use the Xila name or logo as a product mark. To ask about such a use, write to [contact@xila.dev](mailto:contact@xila.dev).

## Authors and license

Xila was created by [Alix ANNERAUD](https://alix.anneraud.fr).

| Component                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | License            |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| [Core](https://github.com/xila-project/core/blob/main/license.md), [Applications](https://github.com/xila-project/applications/blob/main/LICENSE), [Platforms](https://github.com/xila-project/platforms/blob/main/LICENSE), [Tools](https://github.com/xila-project/tools/blob/main/LICENSE)                                                                                                                                                                                                                                                                                                                                                              | Apache License 2.0 |
| [Package manager](https://github.com/xila-project/package_manager/blob/main/LICENSE), [Registry](https://github.com/xila-project/registry/blob/main/LICENSE), [Packaging action](https://github.com/xila-project/package-action/blob/main/LICENSE)                                                                                                                                                                                                                                                                                                                                                                                                         | Apache License 2.0 |
| [Website](https://github.com/xila-project/website/blob/main/LICENSE), [Brand](https://github.com/xila-project/brand/blob/main/LICENSE), [Media](https://github.com/xila-project/media/blob/main/LICENSE)                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Apache License 2.0 |
| [WebAssembly Rust template](https://github.com/xila-project/wasm_application_template/blob/main/LICENSE), [Native Rust template](https://github.com/xila-project/native_rust_application_template/blob/main/LICENSE), [Native C template](https://github.com/xila-project/native_c_application_template/blob/main/LICENSE), [WebAssembly C template](https://github.com/xila-project/wasm_c_application_template/blob/main/LICENSE), [WebAssembly Zig template](https://github.com/xila-project/wasm_zig_application_template/blob/main/LICENSE), [Native Zig template](https://github.com/xila-project/native_zig_application_template/blob/main/LICENSE) | MIT                |
| [Workspace](https://github.com/xila-project/workspace/blob/main/LICENSE)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | MIT                |
