// Live control: shows the screen of a running DipMax and hands over taps and the jog, through the unit's USB console.
// The picture's text format is the one of lcd_capture() in LITEVNA64/aether/lcd.c. Part of DipMax, GPL-3.0-or-later.
(function (root) {
  "use strict";
  const W = 320, H = 480, PROMPT = "ch> ", HEAD = /W (\d+) (\d+) (\d+) (\d+)\r?\n/;

  // The pixels of a window: runs "cccc*n" (RGB565, hex), left to right and top to bottom. null if something is missing.
  function pixels(text, w, h) {
    const rgba = new Uint8ClampedArray(w * h * 4);
    let at = 0;
    for (const run of text.matchAll(/([0-9a-f]{4})\*(\d+)/g)) {
      const c = parseInt(run[1], 16), r = c >> 11, g = (c >> 5) & 63, b = c & 31;
      const end = at + run[2] * 4;
      if (end > rgba.length) return null;
      for (; at < end; at += 4) { rgba[at] = (r * 255) / 31; rgba[at + 1] = (g * 255) / 63; rgba[at + 2] = (b * 255) / 31; rgba[at + 3] = 255; }
    }
    return at === rgba.length ? rgba : null;
  }

  // The console of a running unit. Every line sent is answered with a prompt, and only then may the next one go out.
  // Pictures ("W x0 y0 x1 y1", pixels, "E") come at any time and go to onWindow, a damaged one to onDamage.
  class Console {
    constructor(unit, onWindow, onDamage) {
      this.unit = unit; this.text = ""; this.reply = ""; this.prompts = 0; this.decoder = new TextDecoder("latin1");
      this.onWindow = onWindow || (() => {}); this.onDamage = onDamage || (() => {});
      unit.onData = (bytes) => { this.text += this.decoder.decode(bytes); this.sort(); if (this.wake) this.wake(); };
      unit.onLost = () => { if (this.wake) this.wake(); };
    }
    // Takes apart what has arrived: replies up to a prompt, and whole pictures
    sort() {
      for (;;) {
        const t = this.text, p = t.indexOf(PROMPT), m = HEAD.exec(t);
        if (p >= 0 && (!m || p < m.index)) { this.reply += t.slice(0, p); this.text = t.slice(p + PROMPT.length); this.answer = this.reply; this.reply = ""; this.prompts++; continue; }
        if (!m) return;
        const from = m.index + m[0].length, len = t.slice(from).search(/E|W|ch>/);
        if (len < 0) { if (t.length - from > 2e6) this.text = ""; return; }
        const [x0, y0, x1, y1] = m.slice(1, 5).map(Number), w = x1 - x0 + 1, h = y1 - y0 + 1;
        const whole = t[from + len] === "E", good = whole && w > 0 && h > 0 && x1 < W && y1 < H && pixels(t.slice(from, from + len), w, h);
        this.reply += t.slice(0, m.index); this.text = t.slice(from + len + (whole ? 1 : 0));
        if (good) this.onWindow({ x: x0, y: y0, w, h, rgba: good }); else this.onDamage();
      }
    }
    // Sends one line and gives back its answer. During a calibration or a slow sweep that takes a while, hence the long wait.
    async ask(line, quiet = 30000) {
      const before = this.prompts, gone = () => { if (this.unit.lost) throw new Error("The unit was unplugged or restarted."); };
      gone();
      try { await this.unit.write(new TextEncoder().encode(line + "\r")); } catch (e) { gone(); throw e; }
      while (this.prompts === before) {
        gone();
        const had = this.text.length;
        let timer, late = false;
        await new Promise((r) => { this.wake = r; timer = setTimeout(() => { late = true; r(); }, quiet); });
        clearTimeout(timer);
        this.wake = null;
        gone();
        if (late && this.text.length === had) throw new Error("The unit stopped answering. Is DipMax running and past its power-on picture?");
      }
      return this.answer;
    }
  }

  // Operates a unit that knows `live`: the picture follows by itself, and presses go out one after the other.
  class Remote {
    constructor(con) { this.con = con; this.queue = []; this.stop = false; }
    // false: this version only shows its screen (`capture`)
    async begin(retries = 10) {
      for (let i = 0; ; i++) {
        const a = await this.con.ask("live on");
        if (/live\?/.test(a)) return false;
        if (!/error/.test(a)) return true;
        if (i >= retries || this.stop) throw new Error("The unit does not show its menu yet. Wait for it, then connect again.");
        await new Promise((r) => setTimeout(r, 500));
      }
    }
    // A repeat (the jog held) is dropped while something still waits, so the unit never runs on after the button is let go
    send(line, repeat) {
      if (this.stop || this.queue.length >= (repeat ? 1 : 8)) return false;
      this.queue.push(line); if (this.kick) this.kick();
      return true;
    }
    refresh() { if (!this.queue.includes("live on")) this.send("live on"); }
    async run() {
      while (!this.stop) {
        if (!this.queue.length) {                                      // says every second and a half that somebody still watches
          let timer;
          await new Promise((r) => { this.kick = r; timer = setTimeout(r, 1500); });
          clearTimeout(timer); this.kick = null;
          if (this.stop) break;
        }
        await this.con.ask(this.queue.length ? this.queue[0] : "live");
        this.queue.shift();
      }
      await this.con.ask("live off", 3000).catch(() => {});
    }
    end() { this.stop = true; if (this.kick) this.kick(); }
  }

  // Screen, jog buttons and keys of the page. send(what, repeat, x, y) with what = tap, left, right, push or back.
  function controls(canvas, ids, send) {
    canvas.addEventListener("click", (e) => send("tap", false, Math.min(W - 1, Math.max(0, Math.floor(e.offsetX * W / canvas.clientWidth))), Math.min(H - 1, Math.max(0, Math.floor(e.offsetY * H / canvas.clientHeight)))));
    const keys = { ArrowLeft: "left", ArrowUp: "left", ArrowRight: "right", ArrowDown: "right", Enter: "push", " ": "push", Escape: "back" };
    canvas.addEventListener("keydown", (e) => { if (keys[e.key] && !e.ctrlKey && !e.metaKey && !e.altKey && send(keys[e.key], e.repeat) !== null) e.preventDefault(); });
    // Held, the jog goes on moving, as on the unit
    for (const d of ["left", "right"]) {
      const b = document.getElementById(ids[d]); let hold = 0;
      const stop = () => { clearTimeout(hold); hold = 0; }, go = () => { send(d, true); hold = setTimeout(go, 120); };
      b.onpointerdown = (e) => { if (e.button) return; send(d, false); stop(); hold = setTimeout(go, 400); };
      b.onpointerup = b.onpointerleave = b.onpointercancel = stop;
      b.onclick = (e) => { if (!e.detail) send(d, false); };                                       // from the keyboard
    }
    document.getElementById(ids.push).onclick = () => send("push", false);
    document.getElementById(ids.back).onclick = () => send("back", false);
  }

  const api = { Console, Remote, controls, W, H };
  if (typeof module !== "undefined") module.exports = api; else root.LvMonitor = api;
})(typeof self !== "undefined" ? self : this);
