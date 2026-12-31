// A pretend LiteVNA 64 in its bootloader, for the demo and the test. It talks to no hardware.
(function (root) {
  "use strict";
  class DemoUnit {
    // opts: regs (answers for 0xf0-0xf4), delay (ms a block), stopAfter (blocks, then silence), info (USB ids)
    constructor(opts) {
      this.o = Object.assign({ regs: [2, 1, 2, 0xff, 0], delay: 0, stopAfter: Infinity, info: {} }, opts);
      this.log = []; this.flash = []; this.address = null; this.rebooted = false; this.blocks = 0; this.q = [];
    }
    getInfo() { return this.o.info; }
    async open() {
      this.readable = new ReadableStream({ start: (c) => { this.out = c; } });
      this.writable = new WritableStream({ write: (b) => this.take(b) });
    }
    async close() { this.readable = this.writable = null; }
    async forget() {}
    async take(bytes) {
      this.log.push(...bytes); this.q.push(...bytes);
      const q = this.q;
      while (q.length) {
        const op = q[0];
        if (op === 0x00) q.shift();
        else if (op === 0x0d) {
          q.shift();
          if (this.o.delay) await new Promise((r) => setTimeout(r, this.o.delay));
          if (++this.blocks <= this.o.stopAfter) this.out.enqueue(Uint8Array.of(0x32));
        } else if (op === 0x10) { if (q.length < 2) return; this.out.enqueue(Uint8Array.of(this.o.regs[q[1] - 0xf0])); q.splice(0, 2); }
        else if (op === 0x20) { if (q.length < 3) return; if (q[1] === 0xef && q[2] === 0x5e) this.rebooted = true; q.splice(0, 3); }
        else if (op === 0x22) { if (q.length < 6) return; this.address = (q[2] | q[3] << 8 | q[4] << 16 | q[5] << 24) >>> 0; q.splice(0, 6); }
        else if (op === 0x28) { if (q.length < 3 || q.length < 3 + q[2]) return; this.flash.push(...q.slice(3, 3 + q[2])); q.splice(0, 3 + q[2]); }
        else throw new Error("unknown command " + op);
      }
    }
  }

  // A pretend LiteVNA 64 that runs DipMax: answers `version` and `capture` like the console does.
  class DemoConsole extends DemoUnit {
    constructor(screens) { super({ info: { usbVendorId: 0x1209, usbProductId: 1 } }); this.screens = screens; this.n = 0; this.line = ""; }
    async take(bytes) {
      for (const b of bytes) {
        if (b !== 13) { this.line += String.fromCharCode(b); continue; }
        const line = this.line; this.line = "";
        if (!line) continue;                       // the unit says nothing to an empty line
        let reply = "";
        if (line === "version") reply = "DipMax (unofficial DipStick) for LiteVNA 64 demo\r\n";
        if (line === "capture") reply = this.screens[Math.floor(this.n++ / 3) % this.screens.length];
        const data = new TextEncoder().encode(reply + "ch> ");
        for (let i = 0; i < data.length; i += 4096) this.out.enqueue(data.slice(i, i + 4096));
      }
    }
  }
  // RGBA pixels as the text that `capture` sends, in bands like the unit draws them
  function captureText(rgba, w, h, band = 40) {
    let s = "";
    for (let y = 0; y < h; y += band) {
      const hh = Math.min(band, h - y);
      s += `W 0 ${y} ${w - 1} ${y + hh - 1}\r\n`;
      let last = -1, n = 0;
      const end = () => { if (n) s += last.toString(16).padStart(4, "0") + "*" + n + " "; };
      for (let i = y * w * 4; i < (y + hh) * w * 4; i += 4) {
        const c = (rgba[i] >> 3) << 11 | (rgba[i + 1] >> 2) << 5 | rgba[i + 2] >> 3;
        if (c === last) n++; else { end(); last = c; n = 1; }
      }
      end(); s += "\r\nE\r\n";
    }
    return s;
  }
  DemoUnit.Console = DemoConsole; DemoUnit.captureText = captureText;
  if (typeof module !== "undefined") module.exports = DemoUnit; else root.DemoUnit = DemoUnit;
})(typeof self !== "undefined" ? self : this);
