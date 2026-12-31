// Live monitor: asks a running DipMax for its screen with the console command `capture` and draws the answer.
// The text format is the one of lcd_capture() in LITEVNA64/aether/lcd.c. Part of DipMax, GPL-3.0-or-later.
(function (root) {
  "use strict";
  const W = 320, H = 480, PROMPT = "ch> ";

  // One screen as text: "W x0 y0 x1 y1", its pixels as runs "cccc*n" (RGB565, hex), "E". Returns the windows found.
  function parse(text) {
    const out = [];
    for (const m of text.matchAll(/W (\d+) (\d+) (\d+) (\d+)\r?\n([^EW]*)E/g)) {
      const [x0, y0, x1, y1] = m.slice(1, 5).map(Number), w = x1 - x0 + 1, h = y1 - y0 + 1;
      if (w < 1 || h < 1 || x1 >= W || y1 >= H) throw new Error("damaged picture");
      const rgba = new Uint8ClampedArray(w * h * 4);
      let at = 0;
      for (const run of m[5].matchAll(/([0-9a-f]{4})\*(\d+)/g)) {
        const c = parseInt(run[1], 16), r = c >> 11, g = (c >> 5) & 63, b = c & 31;
        const end = at + run[2] * 4;
        if (end > rgba.length) throw new Error("damaged picture");
        for (; at < end; at += 4) { rgba[at] = (r * 255) / 31; rgba[at + 1] = (g * 255) / 63; rgba[at + 2] = (b * 255) / 31; rgba[at + 3] = 255; }
      }
      if (at !== rgba.length) throw new Error("damaged picture");
      out.push({ x: x0, y: y0, w, h, rgba });
    }
    return out;
  }

  // Sends one console line and gives back everything up to the next prompt.
  // The unit reads the line only between two sweeps, and a slow sweep takes seconds: hence the long wait.
  class Console {
    constructor(unit) {
      this.unit = unit; this.text = ""; this.decoder = new TextDecoder("latin1");
      unit.onData = (bytes) => { this.text += this.decoder.decode(bytes); if (this.wake) this.wake(); };
      unit.onLost = () => { if (this.wake) this.wake(); };
    }
    async ask(line, quiet = 20000) {
      this.text = "";
      await this.unit.write(new TextEncoder().encode(line + "\r"));
      while (!this.text.endsWith(PROMPT)) {
        const before = this.text.length;
        let timer;
        await new Promise((r) => { this.wake = r; timer = setTimeout(r, quiet); });
        clearTimeout(timer);
        this.wake = null;
        if (this.unit.lost) throw new Error("The unit was unplugged or restarted.");
        if (this.text.length === before) throw new Error("The unit stopped answering. Is DipMax running and past its power-on picture?");
      }
      return this.text.slice(0, -PROMPT.length);
    }
  }

  const api = { parse, Console, W, H };
  if (typeof module !== "undefined") module.exports = api; else root.LvMonitor = api;
})(typeof self !== "undefined" ? self : this);
