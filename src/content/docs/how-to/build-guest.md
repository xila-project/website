---
title: "Build a guest application"
docType: how-to
description: "Compile a WebAssembly guest application for Xila using the wasm32-wasip1 target and xila-wasm crate."
---

This guide shows how to compile a WebAssembly (Wasm) guest application in Rust for the `wasm32-wasip1` target so that it runs in Xila.

## Before you begin

- Install Rust 1.100 or newer with the `wasm32-wasip1` target: run `rustup target add wasm32-wasip1`.
- Install [mise](https://mise.jdx.dev/) if you build existing applications in the Applications repository.
- A guest application project, for example the [Wasm application template](https://github.com/xila-project/wasm_application_template).

## Steps

### Build an existing application in the Applications repository

1. In the Applications repository root, trust the local mise configuration:
   ```sh
   mise trust
   ```
2. Build all bundled guest applications:
   ```sh
   mise run build:applications
   ```
   To build one guest, for example Calculator, run:
   ```sh
   cargo build --target wasm32-wasip1 --profile release-wasm -p xila-calculator
   ```

### Configure and build a standalone guest application

1. In your project Cargo manifest (`Cargo.toml`), add `xila-wasm` with default features disabled and guest features enabled:

   ```toml title="Cargo.toml" ins={1-2}
   [target.'cfg(target_arch = "wasm32")'.dependencies]
   wasm = { package = "xila-wasm", git = "https://github.com/xila-project/applications", default-features = false, features = ["guest", "memory_32"] }
   ```

   These features build a console application. For an application that opens a window, start from the [Wasm application template](https://github.com/xila-project/wasm_application_template), which also configures the graphics bindings. Such an application needs a screen, see [Supported hardware](/reference/supported-hardware/).

2. Configure Cargo to target `wasm32-wasip1` in `.cargo/config.toml`:
   ```toml title=".cargo/config.toml" ins={1-2}
   [build]
   target = "wasm32-wasip1"
   ```
3. Optional: Configure release optimizations in `Cargo.toml`:
   ```toml title="Cargo.toml" ins={1-4}
   [profile.release]
   opt-level = "s"
   lto = true
   strip = true
   ```
4. For a board with little RAM, add the linker arguments that keep the linear memory small. A default Rust build starts with more than 1 MiB of linear memory. An Espressif generic board without PSRAM accepts 96 KiB and refuses it, see [guest memory limits](/reference/wasm-runtime/#guest-memory-limits).

   ```toml title=".cargo/config.toml" ins={4-9}
   [build]
   target = "wasm32-wasip1"

   [target.wasm32-wasip1]
   rustflags = [
     "-C", "link-arg=--page-size=1",
     "-C", "link-arg=-zstack-size=16384",
     "-C", "link-arg=--max-memory=65536",
   ]
   ```

   The `RUSTFLAGS` environment variable replaces these arguments. Increase `--max-memory` when the application needs more memory.

5. In your project root, compile the release binary:
   ```sh
   cargo build --release
   ```

## Verify the result

Check that the compiled Wasm binary exists in the target directory:

- For bundled applications, check `target/wasm32-wasip1/release-wasm/calculator.wasm`.
- For standalone applications, check `target/wasm32-wasip1/release/<binary-name>.wasm`.

In the Applications repository root, verify the binary format using the host shell:

```sh
file target/wasm32-wasip1/release-wasm/calculator.wasm
```

The output is similar to:

```text title="Output"
target/wasm32-wasip1/release-wasm/calculator.wasm: WebAssembly (wasm) binary module version 0x1 (MVP)
```

## Troubleshooting

| Symptom                                   | Cause                                                  | Fix                                                           |
| ----------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------- |
| Missing target `wasm32-wasip1`            | The Rust toolchain lacks the WASI target               | Run `rustup target add wasm32-wasip1`                         |
| Host dependencies pulled into compilation | Default features were not disabled on `xila-wasm`      | Set `default-features = false` on `xila-wasm` in `Cargo.toml` |
| Missing `_start` export when running      | The crate was compiled as a library or lacks `fn main` | Add a binary target (`src/main.rs`) with `fn main`            |
| `exceeds the board limit` when running    | The linear memory is too large for the board           | Set the linker arguments of step 4                            |

## Related

- [Run a guest application](/how-to/run-guest/)
- [Build a guest application in C, C++ or Zig](/how-to/build-c-guest/)
- [Add a launcher shortcut](/how-to/add-shortcut/)
- [Guest API](/reference/guest/)
- [Wasm runtime](/reference/wasm-runtime/)
