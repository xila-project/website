// A board console for tests: login, shell, sudo, the `transfer` responder
// and the `package` program, as far as the package panel uses them.

import { FRAME_PREFIX, crc32 } from "../../scripts/console-protocol.mjs";

export function responseFrame(...body) {
  const checksum = new Uint8Array(4);
  new DataView(checksum.buffer).setUint32(0, crc32(body), true);
  return `${FRAME_PREFIX}${btoa(String.fromCharCode(...body, ...checksum))}\n`;
}

const DONE = responseFrame(0x82);
const exited = (status) => responseFrame(0x88, status, 0, 0, 0);

// version, privileged, `maximum_data` as a little-endian u16, services.
const welcome = (version, maximumData) =>
  responseFrame(0x81, version, 1, maximumData & 0xff, maximumData >> 8, 1);

// Split a request body into its length-prefixed fields.
function fields(body, count) {
  const values = [];
  let offset = 1;
  for (let index = 0; index < count; index += 1) {
    const length = body[offset] | (body[offset + 1] << 8);
    values.push(body.subarray(offset + 2, offset + 2 + length));
    offset += 2 + length;
  }
  return values;
}

export function fakeBoard({
  password = "secret",
  loggedInAs = "",
  transferEnabled = true,
  installed = {},
  available = "0.2.0",
  // Largest data field of the board in its welcome message.
  maximumData = 512,
  // Protocol version of the board.
  version = 2,
  // Milliseconds before the first prompt. Keys sent before it wait in the
  // input, as in the receive buffer of a board that starts.
  bootTime = 0,
} = {}) {
  const queue = [];
  const board = {
    commands: [],
    uploads: new Map(),
    chunkSizes: [],
    writeBeginTails: [],
    installed,
    state: bootTime ? "starting" : loggedInAs ? "shell" : "userName",
    userName: loggedInAs,
    transferEnabled,
  };
  let wake = null;
  let input = "";
  let command = "";
  let upload = null;

  const send = (text) => {
    queue.push(new TextEncoder().encode(text));
    wake?.();
  };
  const prompt = () => {
    board.state = "shell";
    send(`${board.userName}@xila:/$ \x1b7`);
  };

  function execute(line) {
    send("\r\n");
    if (line.endsWith("transfer serve")) {
      if (board.transferEnabled) {
        board.state = "transfer";
        send(welcome(version, maximumData));
        return;
      }
      send(
        "transfer: Device transfer is disabled. Run sudo transfer enable to allow it.\r\n",
      );
    } else if (line.endsWith("transfer enable")) {
      board.transferEnabled = true;
    } else if (line.endsWith("transfer disable")) {
      board.transferEnabled = false;
    }
    prompt();
  }

  function runPackage([action, target]) {
    if (action === "list") {
      for (const [name, version] of Object.entries(board.installed)) {
        // `package list` prints only the name of a package without an origin record.
        send(
          version === null ? `${name}\r\n` : `${name}\t${version}\txila\r\n`,
        );
      }
    } else if (action === "remove") {
      delete board.installed[target];
    } else {
      const name = target.slice("/temporary/".length, -"-00000000.xpk".length);
      board.installed[name] = available;
    }
    return 0;
  }

  function request(body) {
    const text = (value) => new TextDecoder().decode(value);
    switch (body[0]) {
      case 0x05: {
        const [path] = fields(body, 1);
        // Kind, path field, size (u64) and, from version 3, the mode (u16).
        const length = 3 + path.length + 8 + (version >= 3 ? 2 : 0);
        if (body.length !== length) {
          send(responseFrame(0x83, 0, 0, 0));
          return;
        }
        board.writeBeginTails.push([...body.subarray(3 + path.length + 8)]);
        upload = { path: text(path), data: [] };
        break;
      }
      case 0x06: {
        const [data] = fields(body, 1);
        board.chunkSizes.push(data.length);
        upload.data.push(...data);
        break;
      }
      case 0x07:
        board.uploads.set(upload.path, upload.data);
        break;
      case 0x08:
        board.uploads.delete(text(fields(body, 1)[0]));
        break;
      case 0x09: {
        const [program, list] = fields(body, 2).map(text);
        const words = list.split("\0");
        board.commands.push([program, ...words].join(" "));
        send(DONE);
        send(exited(runPackage(words)));
        return;
      }
      case 0x0a:
        send(DONE);
        prompt();
        return;
    }
    send(DONE);
  }

  function line(text) {
    if (board.state === "userName") {
      board.userName = text;
      board.state = "password";
      send(`${text}\r\nPassword: `);
    } else if (board.state === "password") {
      if (board.userName && text === password) {
        send("\r\n");
        prompt();
      } else {
        board.state = "userName";
        send("\r\nAuthentication failed: Invalid password\r\nUser name: ");
      }
    } else if (board.state === "sudo") {
      if (text === password) {
        execute(command);
      } else {
        send("\r\nsudo: Authentication failed\r\n");
        prompt();
      }
    } else {
      board.commands.push(text);
      send(text);
      if (text === "exit") {
        board.userName = "";
        board.state = "userName";
        send("\r\nUser name: ");
      } else if (text.startsWith("sudo ")) {
        command = text;
        board.state = "sudo";
        send(`\r\n[sudo] Password for ${board.userName}: `);
      } else {
        send("\r\n");
        prompt();
      }
    }
  }

  function process() {
    if (board.state === "starting") return;
    const end = board.state === "transfer" ? "\n" : "\r";
    for (;;) {
      const cancel = input.indexOf("\x03");
      const index = input.indexOf(end);
      if (
        board.state !== "transfer" &&
        cancel >= 0 &&
        (index < 0 || cancel < index)
      ) {
        // Control+C ends the login attempt and asks for the user name again.
        input = input.slice(cancel + 1);
        if (board.state === "userName" || board.state === "password") {
          board.state = "userName";
          send("^C\r\nUser name: ");
        }
        continue;
      }
      if (index < 0) return;
      const text = input.slice(0, index);
      input = input.slice(index + 1);
      if (end === "\n") {
        const payload = atob(text.slice(FRAME_PREFIX.length));
        request(
          Uint8Array.from(payload.slice(0, -4), (byte) => byte.charCodeAt(0)),
        );
      } else {
        line(text);
      }
    }
  }

  if (bootTime) {
    setTimeout(() => {
      board.state = "userName";
      send("Xila started.\r\nUser name: ");
      process();
    }, bootTime);
  }

  board.transport = {
    async read() {
      while (queue.length === 0) {
        await new Promise((resolve) => {
          wake = resolve;
        });
      }
      return queue.shift();
    },
    async write(bytes) {
      input += new TextDecoder().decode(bytes);
      process();
    },
  };
  return board;
}
