// "Try DipMax here": runs demo.wasm (DipMax's own screens with made-up readings, see tools/web/demo.c).
// This file draws the screen and hands over taps, jog and what is on the ports. Part of DipMax, GPL-3.0-or-later.
(function (root) {
  "use strict";
  const W = 320, H = 480;
  const PARTS = ["Automatic: what the screen asks for", "An antenna", "Nothing", "10 m of RG-58, open at the end", "A 4.7 \u00b5H coil", "A band-pass filter for this band, between the ports",
    "A common-mode choke between the ports", "A short cable between the ports", "OPEN from the kit", "SHORT from the kit", "LOAD from the kit", "The choke's leads, joined", "The choke's leads, apart", "10 m of RG-58, shorted at the end"];
  const START = ["Antenna Check", "Scan Bands", "Smith Chart", "Cable and Loss", "Filter Check", "Choke Check", "Calibrate", "Settings"];

  // The program needs almost nothing from outside: it prints, and it has no files
  function load(module, print) {
    let x;
    const wasi = {
      fd_write(fd, list, count, sum) {
        const v = new DataView(x.memory.buffer); let n = 0;
        for (let i = 0; i < count; i++) { const at = v.getUint32(list + 8 * i, true), len = v.getUint32(list + 8 * i + 4, true); print(new TextDecoder().decode(new Uint8Array(x.memory.buffer, at, len))); n += len; }
        v.setUint32(sum, n, true); return 0;
      },
      fd_prestat_get: () => 8, proc_exit() { throw new Error("The demo stopped."); },
    };
    const rest = Object.fromEntries(WebAssembly.Module.imports(module).map((i) => [i.name, wasi[i.name] || (() => 0)]));
    x = new WebAssembly.Instance(module, { wasi_snapshot_preview1: rest }).exports;
    x._initialize(); x.boot();
    return x;
  }

  function page() {
    const $ = (id) => document.getElementById(id), canvas = $("demo"), ctx = canvas.getContext("2d"), pic = ctx.createImageData(W, H);
    let module, unit = null, ready = false, began = 0, seen = false, timer = 0, loading = false;
    const draw = () => {
      const from = new Uint8Array(unit.memory.buffer, unit.screen(), W * H * 3), to = pic.data;
      for (let i = 0, j = 0; j < to.length; i += 3, j += 4) { to[j] = from[i]; to[j + 1] = from[i + 1]; to[j + 2] = from[i + 2]; to[j + 3] = 255; }
      ctx.putImageData(pic, 0, 0);
      canvas.classList.toggle("turned", !!unit.turned());
      canvas.style.filter = `brightness(${0.35 + 0.0065 * unit.bright()})`;
      const auto = $("part").value === "0", now = ready ? unit.connect(-1) : 1;
      const text = auto && ready ? "Connected now: " + PARTS[now][0].toLowerCase() + PARTS[now].slice(1) + "." : "";
      let line = now >= 8 && now <= 10 && text ? "Connected now: " + PARTS[now] + "." : text;
      if (unit.dark()) line = "The unit is in its bootloader now, dark and waiting for a file. Start over switches it on again.";
      if ($("partNow").textContent !== line) $("partNow").textContent = line;
    };
    const guard = (f) => { try { f(); draw(); } catch (e) { clearInterval(timer); timer = 0; unit = null; $("partNow").textContent = "The demo stopped. Press Start over."; } };
    const up = () => { if (unit && !ready) { ready = true; unit.start(); } };                       // the power-on picture goes
    const act = (f) => { if (unit) guard(() => { up(); f(unit); }); };
    const beat = () => { if (!unit) return; guard(() => { if (!ready && performance.now() - began > 2500) up(); if (ready) unit.tick(performance.now() + 5000 >>> 0); }); };
    const run = () => { const on = seen && !document.hidden && !!unit; if (on && !timer) timer = setInterval(beat, 250); if (!on && timer) { clearInterval(timer); timer = 0; } };
    const boot = () => { unit = load(module, () => {}); ready = false; began = performance.now(); $("part").value = "0"; draw(); run(); };
    const begin = async () => {
      if (loading) return;
      loading = true;
      try {
        const bytes = root.DIPMAX_WASM ? Uint8Array.from(atob(root.DIPMAX_WASM), (c) => c.charCodeAt(0)) : await fetch("demo.wasm").then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
        module = await WebAssembly.compile(bytes); boot();
      } catch (e) { loading = false; console.error(e); $("partNow").textContent = "The demo could not be loaded. Reload the page to try again."; }
    };

    canvas.onclick = (e) => act((u) => u.tap(Math.min(W - 1, Math.max(0, Math.floor(e.offsetX * W / canvas.clientWidth))), Math.min(H - 1, Math.max(0, Math.floor(e.offsetY * H / canvas.clientHeight)))));
    const keys = { ArrowLeft: (u) => u.jog(-1), ArrowUp: (u) => u.jog(-1), ArrowRight: (u) => u.jog(1), ArrowDown: (u) => u.jog(1), Enter: (u) => u.push(0), " ": (u) => u.push(0), Escape: (u) => u.push(1) };
    canvas.onkeydown = (e) => { if (keys[e.key] && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); act(keys[e.key]); } };
    // Held, the jog goes on moving, as on the unit
    for (const [id, d] of [["jl", -1], ["jr", 1]]) {
      const b = $(id); let hold = 0;
      const stop = () => { clearTimeout(hold); hold = 0; }, go = () => { act((u) => u.jog(d)); hold = setTimeout(go, 120); };
      b.onpointerdown = (e) => { if (e.button) return; act((u) => u.jog(d)); stop(); hold = setTimeout(go, 400); };
      b.onpointerup = b.onpointerleave = b.onpointercancel = stop;
      b.onclick = (e) => { if (!e.detail) act((u) => u.jog(d)); };                                   // from the keyboard
    }
    $("jp").onclick = () => act((u) => u.push(0));
    $("jb").onclick = () => act((u) => u.push(1));
    [0, 1, 2, 3, 13, 4, 5, 6, 7, 8, 9, 10].forEach((i) => $("part").add(new Option(PARTS[i], i)));
    $("part").onchange = () => act((u) => u.connect(+$("part").value));
    START.forEach((name, i) => { const b = document.createElement("button"); b.className = "chip"; b.textContent = name; b.onclick = () => act((u) => { u.connect(0); $("part").value = "0"; u.open(i); }); $("chips").append(b); });
    $("again").onclick = () => { if (module) boot(); else { loading = false; begin(); } };
    new IntersectionObserver((list) => { seen = list[list.length - 1].isIntersecting; if (seen) begin(); run(); }, { rootMargin: "200px" }).observe(canvas);
    document.addEventListener("visibilitychange", run);
  }

  if (typeof module !== "undefined") module.exports = { load, PARTS, START }; else page();
})(typeof self !== "undefined" ? self : this);
