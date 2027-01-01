// A pretend LiteVNA 64 in its bootloader, for the demo and the test. It talks to no hardware.
(function (root) {
  "use strict";
  class DemoUnit {
    // opts: regs (answers for 0xf0-0xf4), delay (ms a block), stopAfter (blocks, then silence), info (USB ids)
    constructor(opts) {
      this.o = Object.assign({ regs: [2, 1, 0, 0xff, 0], delay: 0, stopAfter: Infinity, info: {} }, opts);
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

  // A pretend LiteVNA 64 that runs DipMax: `run` is the demo's program (demo.js). It answers the console lines the page sends.
  // old: a version without live control, which only knows `version` and `capture`.
  class DemoConsole extends DemoUnit {
    constructor(run, old) { super({ info: { usbVendorId: 0x1209, usbProductId: 1 } }); this.run = run; this.old = old; this.line = ""; this.ms = 5000; run.start(); }
    say(text) { const data = new TextEncoder().encode(text); for (let i = 0; i < data.length; i += 4096) this.out.enqueue(data.slice(i, i + 4096)); }
    async close() { clearInterval(this.timer); this.timer = 0; await super.close(); }
    async open() { await super.open(); this.timer = setInterval(() => { this.run.tick(this.ms += 250); this.show(); }, 250); }
    // What changed on the screen since last time, as the unit sends it
    show(all) {
      if (!this.live && !all) return;
      const now = new Uint8Array(this.run.memory.buffer, this.run.screen(), 320 * 480 * 3), was = all ? null : this.was;
      this.say(captureText(now, 320, 480, 16, 3, was)); this.was = now.slice();
    }
    async take(bytes) {
      for (const b of bytes) {
        if (b !== 13) { this.line += String.fromCharCode(b); continue; }
        const [cmd, a, c] = this.line.split(" "), line = this.line, u = this.run; this.line = "";
        if (!line) continue;                       // the unit says nothing to an empty line
        if (cmd === "version") this.say("DipMax (unofficial DipStick) for LiteVNA 64 " + (this.old ? "max50" : "max57") + " demo\r\n");
        else if (cmd === "capture") this.show(true);
        else if (this.old) this.say(cmd + "?\r\n");
        else if (cmd === "live") { const all = a === "on" || !this.live; this.live = a !== "off"; if (this.live && all) this.show(true); }
        else if (cmd === "tap") u.tap(+a, +c);
        else if (cmd === "jog") { if (a === "push" || a === "back") u.push(a === "back" ? 1 : 0); else u.jog(a === "right" ? 1 : -1); }
        this.say("ch> "); if (cmd !== "capture") this.show();
      }
    }
  }
  // Pixels (n bytes each, red first) as the text that `capture` sends, in bands like the unit draws them. was: leave out bands that did not change
  function captureText(px, w, h, band = 40, n = 4, was = null) {
    let s = "";
    for (let y = 0; y < h; y += band) {
      const hh = Math.min(band, h - y), from = y * w * n, to = (y + hh) * w * n;
      if (was) { let i = from; while (i < to && px[i] === was[i]) i++; if (i === to) continue; }
      s += `W 0 ${y} ${w - 1} ${y + hh - 1}\r\n`;
      let last = -1, k = 0;
      const end = () => { if (k) s += last.toString(16).padStart(4, "0") + "*" + k + " "; };
      for (let i = from; i < to; i += n) {
        const c = (px[i] >> 3) << 11 | (px[i + 1] >> 2) << 5 | px[i + 2] >> 3;
        if (c === last) k++; else { end(); last = c; k = 1; }
      }
      end(); s += "\r\nE\r\n";
    }
    return s;
  }
  DemoUnit.Console = DemoConsole; DemoUnit.captureText = captureText;
  if (typeof module !== "undefined") module.exports = DemoUnit; else root.DemoUnit = DemoUnit;
})(typeof self !== "undefined" ? self : this);
