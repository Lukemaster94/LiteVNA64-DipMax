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
  if (typeof module !== "undefined") module.exports = DemoUnit; else root.DemoUnit = DemoUnit;
})(typeof self !== "undefined" ? self : this);
