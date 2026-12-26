---
title: "Build a guest application in C"
docType: how-to
description: "Compile a C program to a WebAssembly guest application for Xila with Clang and the WASI C library."
---

This guide shows how to compile a C program to a WebAssembly (Wasm) guest application that prints its arguments in Xila. The compiled file has 27,062 bytes.

This guide covers command-line applications. Xila publishes no C header or library for windows, see [Graphics from C](#graphics-from-c).

## Before you begin

- A Linux computer with Clang 22, LLD 22, Make, curl and tar. LLD 19 cannot link this C library.
- 600 MB of free disk space for the C library and its archive.
- A Xila system that runs a raw Wasm file, for example the [Docker image](/how-to/run-xila-with-docker/).

The commands were checked on Debian 13 with Clang and LLD 22.1.8, GNU Make 4.4.1 and the files of [WASI SDK 34](https://github.com/WebAssembly/wasi-sdk/releases/tag/wasi-sdk-34).

## Steps

1. Create a project directory.

   ```sh
   mkdir -p hello-c/src
   cd hello-c
   ```

2. In this directory, download the C library and the compiler support library. Check and extract the two archives.

   ```sh
   curl -fsSLO https://github.com/WebAssembly/wasi-sdk/releases/download/wasi-sdk-34/wasi-sysroot-34.0.tar.gz
   curl -fsSLO https://github.com/WebAssembly/wasi-sdk/releases/download/wasi-sdk-34/libclang_rt-34.0.tar.gz
   echo "9d813544eeebe38b7b8f2244ed591de46b6db812c6dd1a257ff9f0d2a905a2be  wasi-sysroot-34.0.tar.gz" | sha256sum --check
   echo "eee3e634dcf71aa22b1333391623cf5c9965a637dc428a27b1a858c026c587f1  libclang_rt-34.0.tar.gz" | sha256sum --check
   tar -xzf wasi-sysroot-34.0.tar.gz
   tar -xzf libclang_rt-34.0.tar.gz
   ```

3. Write the program.

   ```c title="src/main.c"
   #include <stdio.h>

   int main(int count, char **arguments) {
     puts("Hello from C");
     for (int index = 1; index < count; index++) {
       printf("Argument %d: %s\n", index, arguments[index]);
     }
     return 0;
   }
   ```

4. Write the build file. Indent the two command lines with a tab character.

   ```makefile title="Makefile"
   CC = clang-22
   SYSROOT = wasi-sysroot-34.0
   BUILTINS = libclang_rt-34.0/wasm32-unknown-wasip1/libclang_rt.builtins.a
   CFLAGS = --target=wasm32-wasip1 --sysroot=$(SYSROOT) -Oz -Wall
   LDFLAGS = -s -nodefaultlibs -Wl,--page-size=1 -Wl,-z,stack-size=16384 -Wl,--max-memory=65536

   target/hello-c.wasm: src/main.c
   	mkdir -p target
   	$(CC) $(CPPFLAGS) $(CFLAGS) $(LDFLAGS) -o $@ src/main.c -lc $(BUILTINS)
   ```

5. Build the application.

   ```sh
   make
   ```

## Verify the result

Copy `target/hello-c.wasm` to the Xila file system. With the Docker image, copy it to `fixtures/app.wasm` and [run the guest](/how-to/run-xila-with-docker/#run-an-existing-guest-instead). In a Xila shell that has this file at `/fixtures/app.wasm`, run:

```sh title="Xila shell"
/applications/executables/wasm --developer-mode /fixtures/app.wasm -- one two
```

After a line about developer mode, the output is:

```text title="Output"
Hello from C
Argument 1: one
Argument 2: two
```

This result comes from the headless runtime 0.1.0 for Linux. No C guest was checked on a board.

## Set the memory and the stack

The linker arguments in `LDFLAGS` set the limits of the application. Increase them when the application needs more.

| Argument              | Effect                                                                                                                     |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `--page-size=1`       | The memory starts at 20,800 bytes. With the default pages of 64 KiB, it starts at 131,072 bytes                            |
| `-z stack-size=16384` | Sets the C stack to 16 KiB. The default is 64 KiB. An overflow stops the guest with `TrapCode(StackOverflow)`              |
| `--max-memory=65536`  | Limits the stack, the static data and the heap to 64 KiB in total. In a test, `malloc` supplied 44,000 bytes in this limit |

Each board also has [guest memory limits](/reference/wasm-runtime/#guest-memory-limits). The smallest are 96 KiB of memory and 64 KiB for the module file.

## C library support

The C library is [wasi-libc](https://github.com/WebAssembly/wasi-libc). These functions were called from a C guest in the headless runtime.

| Area    | Works                                                                                                                                              | Does not work                                                                             |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Input   | `fgets` on `stdin`                                                                                                                                 | `poll` on `stdin`. `isatty` always returns 0                                              |
| Files   | `fopen`, `fprintf`, `fgets`, `fseek`, `stat`, `truncate`, `rename`, `remove`, `mkdir`, `rmdir`, `opendir`, `readdir`, `symlink` to a relative path | `link` and `symlink` to an absolute path return an error. `mkstemp` is not declared       |
| Time    | `time`, `localtime` (UTC), `strftime`, `clock_gettime`, `sleep`, `nanosleep`                                                                       | No failure found                                                                          |
| Memory  | `malloc`, `free`                                                                                                                                   | No failure found                                                                          |
| System  | `getenv`, `getentropy`, `rand`, the exit status of `main`                                                                                          | `pthread_create` returns an error. `fork` is not declared. `system` does not link         |
| Signals | `signal` and `raise` in the same guest, with `-D_WASI_EMULATED_SIGNAL` and `-lwasi-emulated-signal`                                                | No failure found                                                                          |
| Jumps   | Nothing                                                                                                                                            | `setjmp.h` does not compile: it needs Wasm exception handling, which Xila does not enable |
| Network | Nothing                                                                                                                                            | `socket` is not declared                                                                  |

## Graphics from C

The C graphics functions are part of the Rust crate `xila-wasm`. Its [`c_bindings` feature](/reference/guest/#cargo-features) generates the header `xila_graphics.h` during a Cargo build. No release contains this header or a library to link, and no test builds a C guest with a window. [Applications issue 804](https://github.com/xila-project/applications/issues/804) tracks this gap.

For an application with a window, use the [Rust template](https://github.com/xila-project/wasm_application_template). To examine the header, see its [generator](https://github.com/xila-project/applications/blob/42283c0ea2b4be0b6e51f9c1d1bea04e9eb46432/executables/wasm/build/guest.rs) and its [syntax test](https://github.com/xila-project/applications/blob/42283c0ea2b4be0b6e51f9c1d1bea04e9eb46432/executables/wasm/tests/graphics_header.c).

## Package the application

The [package builder](/how-to/publish-package/) runs `make` for a project that has this file beside its `Makefile`:

```json title="xila-package.json"
{
  "format_version": 3,
  "name": "io.github.example.hello-c",
  "version": "0.1.0",
  "target": "wasm32-wasip1",
  "xila_version": "0.1",
  "capabilities": [],
  "build": {
    "artifact": "target/hello-c.wasm"
  },
  "metadata": {
    "summary": "Prints its arguments.",
    "license": "MIT",
    "source": "https://github.com/example/hello-c"
  }
}
```

Keep `$(CPPFLAGS)` in the `Makefile`: the builder uses this variable to remove local paths from the executable. To make the key, the package and its verification, follow steps 2 to 4 of [Publish a package](/how-to/publish-package/#steps).

## Troubleshooting

| Symptom                                                | Cause                                 | Fix                                          |
| ------------------------------------------------------ | ------------------------------------- | -------------------------------------------- |
| `undefined symbol: __wasm_first_page_end`              | LLD is older than the C library needs | Use Clang 22 and LLD 22                      |
| `missing separator` from Make                          | The command lines start with spaces   | Start each command line with a tab character |
| `Error: Wasm(Error { kind: TrapCode(StackOverflow) })` | The C stack is full                   | Increase `stack-size` and `--max-memory`     |

## Related

- [Run a guest application](/how-to/run-guest/)
- [Build a guest application in Rust](/how-to/build-guest/)
- [Wasm runtime](/reference/wasm-runtime/)
