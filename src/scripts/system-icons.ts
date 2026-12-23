/*
 * The pictures of the map of the system (decision record 0056): stroke paths
 * around the point 0 0, about 16 units wide. They are drawn for this map.
 */
import type { BlockId } from "./system-layout";

export const ICONS: Partial<Record<BlockId, string>> = {
  guest:
    "M-4-5H4a5 5 0 0 1 0 10H-4a5 5 0 0 1 0-10ZM1 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0",
  home: "M-8 0L0-7L8 0M-5.5-2V7H5.5V-2M-1.5 7V2.5H1.5V7",
  dashboard: "M-7-7H-1V1H-7ZM2-7H7V-3H2ZM2 0H7V7H2ZM-7 4H-1V7H-7Z",
  program:
    "M-3.5-7C-7-7-4 0-8 0C-4 0-7 7-3.5 7M3.5-7C7-7 4 0 8 0C4 0 7 7 3.5 7",
  shells: "M-7-5L-2 0L-7 5M0 5H7",
  settings:
    "M-7-5H1M5-5H7M-7 0H-4M0 0H7M-7 5H2M6 5H7M1-5a2 2 0 1 0 4 0a2 2 0 1 0-4 0M-4 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M2 5a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
  manager: "M-8 6V-6H-2L0-3.5H8V6Z",
  installer: "M-7-1V7H7V-1M0-8V2.5M-4-1L0 3L4-1",

  tasks: "M-7-5H2M-3 0H7M-7 5H0",
  memory: "M-7-7H7V7H-7ZM-7 0H7M0-7V7M3.5-7V0M-3.5 0V7",
  executables: "M-7-7H7V7H-7ZM-2.5-3.5L3.5 0L-2.5 3.5Z",
  users: "M-3.5-4a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M-7 7a7 6 0 0 1 14 0",
  accounts: "M-8 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M-1 0H8M5 0V4M8 0V3",
  time: "M-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M0-4V0L3 2",
  log: "M-6-8H3L6-5V8H-6ZM-3-2H3M-3 2H3",
  lifecycle:
    "M6.5-2.5A7 7 0 0 0-6.5-2.5M-6.5 2.5A7 7 0 0 0 6.5 2.5M7-7V-2.5H2.5M-7 7V2.5H-2.5",
  graphics: "M-8-7H4V4H-8ZM-8-3.5H4M4-1H8V8H-3V4",
  audio: "M-7-2V2M-3.5-6V6M0-3V3M3.5-7V7M7-2V2",
  network:
    "M-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M-7 0H7M0-7a10 10 0 0 0 0 14a10 10 0 0 0 0-14",
  signatures:
    "M0-8L7-5.5V0C7 4 4 7 0 8.5C-4 7-7 4-7 0V-5.5ZM-3 0L-.8 2.4L3.4-2.4",
  services:
    "M-7-7H7V-1.5H-7ZM-7 1.5H7V7H-7ZM-4-4.2H-3.9M-4 4.3H-3.9M0-4.2H4M0 4.3H4",
  http: "M-7-4L-3 0L-7 4M1-7L-2 7M7-4L3 0L7 4",
  zones: "M-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M-8 0H8M0-8V8M0 0L4-4",
  firmware:
    "M-5-5H5V5H-5ZM0 3V-2.5M-2.5-.5L0-3L2.5-.5M-3-8V-5M3-8V-5M-3 5V8M3 5V8M-8-3H-5M-8 3H-5M5-3H8M5 3H8",
  crash: "M0-7L8 7H-8ZM0-2V2M0 4.5V4.6",
  neural:
    "M-7-4a2 2 0 1 0 4 0a2 2 0 1 0-4 0M-7 4a2 2 0 1 0 4 0a2 2 0 1 0-4 0M3 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M-3.2-3.2L3.2-.8M-3.2 3.2L3.2 .8",
  bluetooth: "M-5-4L5 4L0 8V-8L5-4L-5 4",

  touch:
    "M-2 1V-5.5a2 2 0 0 1 4 0V-.5L5.5 .5a2 2 0 0 1 1.5 2.4L6 8H-1L-5.4 3a1.6 1.6 0 0 1 2.4-2Z",
  display: "M-8-6H8V4H-8ZM-3 7H3",
  speaker:
    "M-7-2.5H-4L0-6V6L-4 2.5H-7ZM3-3a4 4 0 0 1 0 6M5.5-5.5a8 8 0 0 1 0 11",
  gpio: "M-3.5 6V-6M-6.5-3L-3.5-6L-.5-3M3.5-6V6M.5 3L3.5 6L6.5 3",
  pwm: "M-8 4H-6V-4H-1V4H2.5V-4H4.5V4H8",
  adc: "M-8 0C-6-8-3-8 0 0S6 8 8 0",
  dac: "M-8 5H-4V2H-1V-2H3V-5H8",
  uart: "M-7-3H6M3-6L6-3L3 0M7 3H-6M-3 0L-6 3L-3 6",
  i2c: "M-8 3H8M-8 6.5H8M-5 3V-2M5 3V-2M-7.5-7H-2.5V-2H-7.5ZM2.5-7H7.5V-2H2.5Z",
  spi: "M-8-2.5H-3V2.5H-8ZM3-7H8V-2H3ZM3 2H8V7H3ZM-3 0H0M3-4.5H0V4.5H3",
  can: "M-8-4C-3-4 3 4 8 4M-8 4C-3 4 3-4 8-4",
  wire: "M-8 0H-3M3 0H8M-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0",
  storage: "M-6-4H6V4H-6ZM-3-4V-7M0-4V-7M3-4V-7M-3 4V7M0 4V7M3 4V7",
  card: "M-5-7H2L5-4V7H-5ZM-2-4V-2M1-4V-2",
  wifi: "M-8-2a11 11 0 0 1 16 0M-4.5 2a6.5 6.5 0 0 1 9 0M0 5.5V5.6",
  usb: "M0 7V-7M-2.5-4.5L0-7.5L2.5-4.5M0 4L-5 1V-2M0 1.5L5-1V-3.5",
  clock: "M-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M0-4V0L3 2",
  watchdog: "M-8 0H-4L-2-6L2 6L4 0H8",
  processor: "M-13-13H13V13H-13ZM-7-7H7V7H-7ZM-3-3H3V3H-3Z",
  flash: "M-14-13H14V13H-14ZM-14-4.3H14M-14 4.3H14M-4.7-13V13M4.7-13V13",
  radio:
    "M0 0V17M-5 17H5M-7 7a11 11 0 0 1 0-15M7 7a11 11 0 0 0 0-15M-14 13a20 20 0 0 1 0-27M14 13a20 20 0 0 0 0-27M-2-1a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
  power: "M1-8L-5 1H0L-1 8L5-1H0Z",
};
