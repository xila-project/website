// A console session on a Xila board: log in, start the `transfer` responder,
// send files and run programs. The transport is an open byte stream:
// `read()` resolves to a chunk (or `undefined` at its end) and `write(bytes)`
// sends bytes. The prompts are those of an English board image.

import {
  CHUNK_SIZE,
  FRAME_PREFIX,
  VERSIONS,
  decodeFrame,
  encodeFrame,
} from "./console-protocol.mjs";

const PATTERNS = {
  line: /^([^\n]*)\n/,
  frame: /~XC([A-Za-z0-9+/=]+)\r*\n/,
  userName: /User name: /,
  password: /Password: /,
  newAccount: /No account exists\.|New password: /,
  sudo: /\[sudo\] Password for [^\n]*?: /,
  shell: /([^\s@\x1b]+)@[^\s:]+:[^\r\n]*\$ /,
};

const LOGIN = ["userName", "password", "newAccount", "shell"];
const PROMPT_TIMEOUT = 15_000;
const BOOT_TIMEOUT = 30_000;
const PROGRAM_TIMEOUT = 300_000;
// Silence that shows the board has answered every key sent before.
const SETTLE_TIME = 300;
const TIMEOUT = Symbol("timeout");

export class BoardError extends Error {
  constructor(message, code) {
    super(message);
    this.code = code;
  }
}

// The buffer holds one character for each byte.
const readable = (text) =>
  new TextDecoder()
    .decode(Uint8Array.from(text, (character) => character.charCodeAt(0)))
    .replace(/\x1b\[[0-9;?]*[A-Za-z]|\x1b[78]|\r/g, "")
    .trim();

export class BoardConsole {
  constructor(transport, { onOutput = () => {}, timeouts = {} } = {}) {
    this.transport = transport;
    this.onOutput = onOutput;
    this.timeouts = {
      probe: 3000,
      prompt: PROMPT_TIMEOUT,
      boot: BOOT_TIMEOUT,
      program: PROGRAM_TIMEOUT,
      settle: SETTLE_TIME,
      ...timeouts,
    };
    this.buffer = "";
    this.pending = null;
    this.userName = "";
    this.loggedIn = false;
    // Protocol version of the board, from the greeting of `transfer`.
    this.version = null;
  }

  async write(text) {
    await this.transport.write(new TextEncoder().encode(text));
  }

  // A read that is still in progress stays pending for the next call.
  async fill(deadline) {
    this.pending ??= this.transport.read();
    let timer;
    const timeout = new Promise((resolve) => {
      timer = setTimeout(resolve, Math.max(0, deadline - Date.now()), TIMEOUT);
    });
    const chunk = await Promise.race([this.pending, timeout]);
    clearTimeout(timer);
    if (chunk === TIMEOUT) return false;
    this.pending = null;
    if (chunk === undefined) {
      throw new BoardError("The board closed the connection.");
    }
    for (const byte of chunk) this.buffer += String.fromCharCode(byte);
    return true;
  }

  /** Wait for the first of the named patterns. Returns `null` on timeout. */
  async expect(names, timeout = this.timeouts.prompt) {
    const deadline = Date.now() + timeout;
    for (;;) {
      let found = null;
      for (const name of names) {
        const match = PATTERNS[name].exec(this.buffer);
        if (match && (!found || match.index < found.match.index)) {
          found = { name, match };
        }
      }
      if (found) {
        found.before = this.buffer.slice(0, found.match.index);
        this.buffer = this.buffer.slice(
          found.match.index + found.match[0].length,
        );
        return found;
      }
      if (!(await this.fill(deadline))) return null;
    }
  }

  // Read until the board is silent for `timeouts.settle`, for at most
  // `timeouts.prompt`.
  async settle() {
    const end = Date.now() + this.timeouts.prompt;
    while (Date.now() < end) {
      const quiet = Math.min(end, Date.now() + this.timeouts.settle);
      if (!(await this.fill(quiet))) return;
    }
  }

  // The keys that `logIn` sends to find the prompt can still be in transit
  // when the first prompt appears, for example while the board starts. Each
  // of them can make the board show another prompt. Answer only the last one,
  // or the user name goes to an earlier prompt and the board refuses it.
  async latestLoginPrompt(found) {
    await this.settle();
    for (let next; (next = await this.expect(LOGIN, 0));) found = next;
    return found;
  }

  async require(names, timeout) {
    const found = await this.expect(names, timeout);
    if (!found) throw new BoardError("The board did not answer.");
    return found;
  }

  emit(text) {
    const line = readable(text);
    if (line) this.onOutput(line);
  }

  /** Read the next response. Console text before it goes to `onOutput`. */
  async message(timeout = this.timeouts.prompt) {
    const deadline = Date.now() + timeout;
    for (;;) {
      const [, line] = (await this.require(["line"], deadline - Date.now()))
        .match;
      const start = line.lastIndexOf(FRAME_PREFIX);
      this.emit(start < 0 ? line : line.slice(0, start));
      if (start < 0) continue;
      const message = decodeFrame(
        line.slice(start + FRAME_PREFIX.length).replace(/\r+$/, ""),
      );
      if (message) return message;
    }
  }

  async logIn(userName, password) {
    this.userName = userName;
    await this.write("\r");
    let found = await this.expect(LOGIN, this.timeouts.probe);
    if (!found) {
      // Control+C ends a session that an earlier page left open. A board that
      // restarts when the port opens needs some seconds to show its prompt.
      await this.write("\x03\r");
      found = await this.require(LOGIN, this.timeouts.boot);
    }
    for (let step = 0; step < 4; step += 1) {
      found = await this.latestLoginPrompt(found);
      if (found.name === "newAccount") {
        throw new BoardError(
          "The board has no password yet. Create the account in a terminal first.",
        );
      }
      if (found.name === "userName") return this.enter(userName, password);
      if (found.name === "shell" && found.match[1] === userName) return;
      // Leave an empty login attempt, or the session of another user.
      await this.write(found.name === "shell" ? "exit\r" : "\r");
      found = await this.require(LOGIN);
    }
    throw new BoardError("The board did not show a login prompt.");
  }

  async enter(userName, password) {
    await this.write(`${userName}\r`);
    await this.require(["password"]);
    await this.write(`${password}\r`);
    const found = await this.require(["shell", "userName", "newAccount"]);
    if (found.name !== "shell") {
      // The shell does not echo a password, but never show one if it does.
      const reply = readable(found.before).replaceAll(password, "…");
      throw new BoardError(
        `The board refused the user name or the password.${reply ? ` The board answered: ${reply}` : ""}`,
      );
    }
    this.loggedIn = true;
  }

  // Type a command as root and wait for one of `names`.
  async elevate(command, password, names) {
    const prefix = this.userName === "root" ? "" : "sudo ";
    await this.write(`${prefix}${command}\r`);
    let found = await this.require([...names, "sudo"]);
    if (found.name === "sudo") {
      await this.write(`${password}\r`);
      found = await this.require([...names, "sudo"]);
    }
    if (found.name === "sudo") {
      throw new BoardError("sudo refused the password.");
    }
    return found;
  }

  async enableTransfer(password, enabled) {
    const command = `transfer ${enabled ? "enable" : "disable"}`;
    const found = await this.elevate(command, password, ["shell"]);
    if (/(sudo|transfer): /.test(found.before)) {
      throw new BoardError(readable(found.before));
    }
  }

  async startTransfer(password) {
    const found = await this.elevate("transfer serve", password, [
      "frame",
      "shell",
    ]);
    if (found.name === "shell") {
      if (found.before.includes("Device transfer is disabled")) {
        throw new BoardError(
          "File transfer is disabled on this board.",
          "disabled",
        );
      }
      throw new BoardError(
        `The board did not start the transfer: ${readable(found.before)}`,
      );
    }
    const welcome = decodeFrame(found.match[1]);
    if (welcome?.type === "welcome" && !VERSIONS.includes(welcome.version)) {
      // Name the older side, so that the visitor knows what to update.
      const advice =
        welcome.version < VERSIONS[0]
          ? "The system of the board is older. Update the system of the board."
          : "This page is older. Reload the page.";
      throw new BoardError(
        `The board uses version ${welcome.version} of the console protocol and this page uses versions ${VERSIONS.join(" and ")}. ${advice}`,
      );
    }
    if (
      welcome?.type !== "welcome" ||
      !welcome.privileged ||
      !welcome.fileTransfer
    ) {
      throw new BoardError("This page cannot use the transfer of this board.");
    }
    if (welcome.maximumData < CHUNK_SIZE) {
      throw new BoardError(
        `This board accepts at most ${welcome.maximumData} bytes per data frame, but this page sends ${CHUNK_SIZE}. Update the system of the board to a newer version.`,
      );
    }
    this.version = welcome.version;
  }

  async request(message) {
    await this.write(encodeFrame(message, this.version));
    const reply = await this.message();
    if (reply.type === "failure") throw new BoardError(reply.text);
    return reply;
  }

  async writeFile(path, bytes, digest, onProgress = () => {}) {
    await this.request({ type: "writeBegin", path, size: bytes.length });
    for (let offset = 0; offset < bytes.length; offset += CHUNK_SIZE) {
      const data = bytes.subarray(offset, offset + CHUNK_SIZE);
      await this.request({ type: "writeData", data });
      onProgress(offset + data.length, bytes.length);
    }
    await this.request({ type: "writeEnd", digest });
  }

  /** Run an executable. Returns its exit status. */
  async run(path, programArguments) {
    await this.request({ type: "run", path, arguments: programArguments });
    for (;;) {
      const reply = await this.message(this.timeouts.program);
      if (reply.type === "exited") return reply.status;
    }
  }

  async endTransfer() {
    await this.request({ type: "end" });
    await this.require(["shell"]);
  }

  /** Log out, when this object logged in. */
  async logOut() {
    if (!this.loggedIn) return;
    this.loggedIn = false;
    await this.write("exit\r");
    // Wait, so that the port does not close before the board reads the line.
    await this.expect(["userName"], this.timeouts.probe);
  }

  /**
   * Stop a session after an error. The console can be in any state. With
   * `logOut: false`, the shell stays open for clean-up commands.
   */
  async abort({ logOut = true } = {}) {
    await this.write("\x03");
    await this.expect(["shell"], this.timeouts.probe);
    if (logOut) await this.logOut();
  }
}
