/*
 * One documented way to deliver or load code on each system (decision record
 * 0044). Why Xila shows each column. The home page shows a short table.
 */
export interface UpdateMethod {
  name: string;
  /** What a developer ships when the code changes. */
  file: string;
  check: string;
  action: string;
  /** The page that documents the method. */
  source: string;
  href: string;
}

export const UPDATE_METHODS: UpdateMethod[] = [
  {
    name: "Xila",
    file: "Signed WebAssembly package",
    check: "The installer verifies the manifest signature and each file hash.",
    action:
      "A user with sudo rights starts the update. The installer replaces the application bundle and keeps user data.",
    source: "Package management",
    href: "/explanation/package-management/",
  },
  {
    name: "Zephyr",
    file: "ELF extension",
    check:
      "The loader checks the ELF file type, byte order and processor architecture.",
    action: "Load the extension and link it to the running program.",
    source: "Zephyr extension loader",
    href: "https://github.com/zephyrproject-rtos/zephyr/blob/69b0171c0427674907680d92fcfbca3603b885f9/subsys/llext/llext_load.c#L163-L206",
  },
  {
    name: "Apache NuttX",
    file: "ELF executable",
    check: "The loader checks which registered format recognizes the file.",
    action: "Load the file from the file system and run it as a program.",
    source: "Binary loader",
    href: "https://nuttx.apache.org/docs/latest/os/binfmt/index.html",
  },
  {
    name: "ESP-IDF",
    file: "Application firmware image",
    check: "The device verifies the image in the inactive slot.",
    action: "Select the new slot for the next boot.",
    source: "Over-the-air updates",
    href: "https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/system/ota.html",
  },
  {
    name: "FreeRTOS",
    file: "Firmware image",
    check: "The AWS IoT update agent verifies the firmware signature.",
    action: "Download the image and install it after verification.",
    source: "AWS IoT updates",
    href: "https://docs.aws.amazon.com/freertos/latest/userguide/freertos-ota-dev.html",
  },
];
