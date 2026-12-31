// Sends a firmware file to a LiteVNA 64 through Zeenko's bootloader, from the browser (Web Serial).
// Same bytes and same checks as LITEVNA64/lv_flash.py, plus stricter ones. Part of DipMax, GPL-3.0-or-later.
// The bootloader itself (0x08000000-0x08003FFF) is never written: images start at 0x08004000.
(function (root) {
  "use strict";

  const FLASH_START = 0x08004000;
  const MAX_SIZE = 0x08040000 - FLASH_START;   // 245760: a file this long or longer did not arrive whole on a unit
  const BLOCK = 1200;                          // bytes per acknowledged block
  const TIMEOUT = 5000;
  const REGS = [0xf0, 0xf1, 0xf2, 0xf3, 0xf4];
  const hex = (n, w) => "0x" + n.toString(16).padStart(w || 2, "0");
  const dump = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(" ");
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function checkImage(image) {
    if (image.length < 1024) throw new Error(`This file has only ${image.length} bytes. It is not a firmware file.`);
    if (image.length >= MAX_SIZE)
      throw new Error(`This file has ${image.length} bytes. Only files under ${MAX_SIZE} bytes are sent here, because a longer one did not arrive whole on a unit.`);
    const view = new DataView(image.buffer, image.byteOffset, image.length);
    const stack = view.getUint32(0, true), entry = view.getUint32(4, true);
    if (!(stack > 0x20000000 && stack <= 0x20038000))
      throw new Error("This is not a firmware file for the LiteVNA 64's processor.");
    if (!(entry >= FLASH_START && entry < FLASH_START + image.length && entry & 1))
      throw new Error(`This firmware is not built for the address ${hex(FLASH_START, 8)}, so it would not start.`);
  }

  // Why this unit must not be written, or null if it is a unit waiting in its bootloader.
  function refusal(id) {
    if (id[0xf0] !== 2 || id[0xf1] !== 1) return "This does not answer like a LiteVNA 64. Nothing was sent to it.";
    if (id[0xf3] !== 0xff) return "The unit is running its firmware. Switch it off, then switch it on with the jog pressed in.";
    // The bootloader of a 64-0.3.3 answers 0 here, so 0 says nothing about the hardware. Any other number but 2 is another board.
    if (id[0xf2] !== 0 && id[0xf2] !== 2) return `The unit reports hardware revision ${id[0xf2]}. DipMax is only for revision 2. Nothing was sent to it.`;
    return null;
  }

  function blockCommand(data) {
    const out = [];
    for (let i = 0; i < data.length; i += 255) {
      const chunk = data.subarray(i, i + 255);
      out.push(0x28, 0xe4, chunk.length, ...chunk);
    }
    out.push(0x0d);
    return Uint8Array.from(out);
  }

  class Unit {
    constructor(port, log) { this.port = port; this.log = log || (() => {}); this.buf = []; this.wake = null; this.lost = false; }

    async open() {
      await this.port.open({ baudRate: 115200, bufferSize: 4096 });
      this.reader = this.port.readable.getReader();
      this.writer = this.port.writable.getWriter();
      this.pump = (async () => {
        try {
          for (;;) {
            const { value, done } = await this.reader.read();
            if (done) break;
            if (this.onData) { this.onData(value); continue; }   // the live monitor reads text
            this.buf.push(...value);
            if (this.wake) this.wake();
          }
        } catch (e) { /* unplugged or restarted */ }
        this.lost = true;
        if (this.wake) this.wake();
        if (this.onLost) this.onLost();
      })();
    }

    async read(n) {
      const end = Date.now() + TIMEOUT;
      while (this.buf.length < n) {
        const left = end - Date.now();
        if (this.lost || left <= 0) return null;
        let timer;
        await new Promise((r) => { this.wake = r; timer = setTimeout(r, left); });
        clearTimeout(timer);
        this.wake = null;
      }
      return this.buf.splice(0, n);
    }

    async write(bytes) {
      let timer;
      const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error("The unit stopped taking data.")), TIMEOUT); });
      const sent = this.writer.write(bytes);
      sent.catch(() => {});
      try { await Promise.race([sent, late]); } finally { clearTimeout(timer); }
    }

    // Reads registers 0xf0-0xf4. Changes nothing on the unit.
    async identity() {
      await this.write(new Uint8Array(8));     // brings the protocol to a known state
      await sleep(50);
      this.buf.length = 0;
      const ask = REGS.flatMap((r) => [0x10, r]);
      this.log("TX " + dump(ask));
      await this.write(Uint8Array.from(ask));
      const reply = await this.read(REGS.length);
      if (!reply) throw new Error("No answer. Is this the right port, and is the unit in its bootloader?");
      this.log("RX " + dump(reply));
      return Object.fromEntries(REGS.map((r, i) => [r, reply[i]]));
    }

    async flash(image, onProgress) {
      checkImage(image);
      const no = refusal(await this.identity());   // asked again right before writing
      if (no) throw new Error(no);
      const a = FLASH_START;
      let started = false;
      try {
        started = true;
        const start = [0x22, 0xe0, a & 255, (a >> 8) & 255, (a >> 16) & 255, a >>> 24], blocks = Math.ceil(image.length / BLOCK);
        this.log(`TX ${dump(start)}  write from ${hex(a, 8)}`);
        await this.write(Uint8Array.from(start));
        for (let at = 0; at < image.length; at += BLOCK) {
          await this.write(blockCommand(image.subarray(at, at + BLOCK)));
          const ack = await this.read(1), block = `${String(at / BLOCK + 1).padStart(3)}/${blocks}  ${hex(a + at, 8)}`;
          if (!ack) { this.log(`TX ${block}  no answer`); throw new Error(`No answer after ${at} of ${image.length} bytes.`); }
          this.log(`TX ${block}  RX ${dump(ack)}`);
          onProgress(Math.min(at + BLOCK, image.length), image.length);
        }
      } catch (e) { e.incomplete = started; throw e; }
      this.log("TX 20 ef 5e  restart");
      try { await this.write(Uint8Array.of(0x20, 0xef, 0x5e)); await sleep(300); } catch (e) { /* it restarts at once */ }
    }

    async close() {
      try { await this.reader.cancel(); } catch (e) { /* gone */ }
      try { this.reader.releaseLock(); } catch (e) { /* gone */ }
      try { this.writer.abort().catch(() => {}); this.writer.releaseLock(); } catch (e) { /* gone */ }
      try { await this.port.close(); } catch (e) { /* gone */ }
    }
  }

  const api = { Unit, checkImage, refusal, FLASH_START, MAX_SIZE, REGS, hex };
  if (typeof module !== "undefined") module.exports = api; else root.LvFlasher = api;
})(typeof self !== "undefined" ? self : this);
