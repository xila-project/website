---
title: "Copy files and run programs with xila device"
docType: how-to
description: "Copy files and run programs on a Xila board from your computer over its serial console."
---

Use `xila device` from your computer to copy files and run programs on a board. Each command uses the serial console session that you opened on the board.

## Before you begin

- [Install the `xila` command line](https://github.com/xila-project/tools/blob/main/README.md#install) with its default features. Run `xila device --help` in your host shell to check that the command is available.
- [Install Xila on your board](/how-to/install-on-a-board/) and identify its serial console port. Log in on that console with an account in the `sudo` group, such as the first account you created.
- Use firmware built with the Cargo feature `console_management`. The [board manager](/board-flasher/) offers development builds for the WT32-SC01, WT32-SC01 Plus, ESP32 generic, ESP32-S3 generic and ESP32-C6 generic boards that include this feature. The development builds for the Arduino Nano 33 BLE and the ESP32-C3 generic board omit it. Local board builds also omit it by default. When you build locally, add `--features console_management` to the board's Cargo build and flash the resulting firmware. See the [Platforms board build instructions](https://github.com/xila-project/platforms/blob/main/examples/boards/README.md).

The [hardware test record](/reference/supported-hardware/#hardware-test-record) covers the copy of package files to the two WT32 boards. No test of all the steps below is recorded.

## Steps

### Enable transfers

1. At the serial console prompt, run these commands in the Xila shell. The second command reports `enabled`. The setting persists across restarts.

   ```text title="Xila shell"
   sudo transfer enable
   transfer status
   ```

2. Leave the shell at an empty prompt. Close the serial terminal to free the port. Keep the board running and the console session logged in.
3. In a host shell, open a new directory for the test files. Set `PORT` to the same serial console port. This example uses a Linux port name.

   ```sh
   PORT=/dev/ttyACM0
   ```

Each `xila device` command waits for the shell prompt, starts `transfer serve` automatically and returns the console to the shell when it finishes. The host uses 115200 baud by default. If your console uses another speed, put `--baud-rate` and the rate before the subcommand.

### Copy and inspect a test file

1. In the host shell, create a test file in your working directory and list the device directory.

   ```sh
   printf '%s\n' 'Hello from the host' > device-example.txt
   xila device --port "$PORT" list /temporary
   ```

2. From the same host directory, set `DEVICE_FILE` to an unused path in `/temporary` and upload the file. A successful upload replaces an existing destination file.

   ```sh
   DEVICE_FILE=/temporary/device-example.txt
   xila device --port "$PORT" push ./device-example.txt "$DEVICE_FILE"
   ```

3. From the same host directory, check the device file, download it and compare it with the original. Choose a new local filename if `device-copy.txt` already exists. Downloads require a new destination file.

   ```sh
   xila device --port "$PORT" metadata "$DEVICE_FILE"
   xila device --port "$PORT" pull "$DEVICE_FILE" ./device-copy.txt
   cmp ./device-example.txt ./device-copy.txt
   ```

Use absolute paths for device files. The file permissions of the logged-in user apply. Uploading, removing and running also require root or membership in the `sudo` group.

### Run a program

In the same host shell, run an executable that is available on the board. On the WT32-SC01 Plus development build, this command lists installed packages.

```sh
xila device --port "$PORT" run package -- list
```

Give the executable's absolute device path or use its name if it is in `/applications/executables`. Put the program arguments after `--`. The command displays the program's console output and reports a nonzero exit status as an error. Choose a program that can run without keyboard input.

### Remove the test file and disable transfers

1. In the same host shell, remove the device test file. Check the path before you run the command. `remove` deletes a file or an empty directory.

   ```sh
   xila device --port "$PORT" remove "$DEVICE_FILE"
   xila device --port "$PORT" list /temporary
   ```

2. Reopen the serial terminal on the same port. In the Xila shell, disable transfers and check the setting.

   ```text title="Xila shell"
   sudo transfer disable
   transfer status
   ```

## Verify the result

- The upload and download each report how many bytes they verified. `metadata` reports the file kind and size, and `cmp` completes without output when the files match.
- `run package -- list` shows the installed packages. It can complete without output if there are none.
- After removal, the directory listing omits the test file. In the Xila shell, `transfer status` reports `disabled`.

## Troubleshooting

- If the host reports `The device did not send a response.`, check the port and serial speed. Reopen the serial terminal and log in again if the board reset. Close the terminal with the shell at an empty prompt before you retry.
- If the board reports that device transfer is disabled, use `sudo transfer enable` in the Xila shell. If the shell cannot find `transfer`, check that the installed firmware includes `console_management`.
- If a quiet program exceeds the default 10-second host idle timeout, put `--timeout` and a longer interval in seconds before `run`.

## Related

- [Run a guest application](/how-to/run-guest/)
- [Install Xila on a board](/how-to/install-on-a-board/)
- [Serial connection options for `xila device`](https://github.com/xila-project/tools/blob/main/README.md#running-devices)
