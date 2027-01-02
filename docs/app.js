// The installer page: files, steps and messages. The protocol is in flasher.js. Part of DipMax, GPL-3.0-or-later.
{
  "use strict";
  let FW = LvVersions[0];                              // the version chosen in the history (versions.js)

  const { Unit, checkImage, refusal, MAX_SIZE, FLASH_START, REGS, hex } = LvFlasher;
  const $ = (id) => document.getElementById(id);
  const demo = window.DIPMAX_DEMO || new URLSearchParams(location.search).has("demo");
  const can = demo || "serial" in navigator;
  const LINUX = /Linux/.test(navigator.userAgent) ? " On Linux your account must also be in the group dialout, see “On Linux” in step 3." : "";
  let unit = null, image = null, finished = false, label = "DipMax " + FW.name, own = null, busy = false;

  const say = (text, kind) => { $("msg").textContent = text; $("msg").className = kind || ""; };
  const done = (step, on) => $(step).classList.toggle("done", on);
  const show = (screen, text, plugged) => { $("unit").dataset.screen = screen; $("unit").classList.toggle("plugged", plugged); $("unitSays").textContent = text; };
  const lines = [];
  const log = (line) => { lines.push(line); $("log").textContent = lines.join("\n"); $("log").scrollTop = $("log").scrollHeight; };
  const fill = (n) => { $("sent").style.width = (n / MAX_SIZE) * 100 + "%"; };
  const idle = () => show("splash", "", false);

  function refresh() {
    const ready = $("c1").checked && $("c2").checked;
    done("s1", ready); done("s2", !!unit || finished); done("s3", !!unit || finished); done("s4", finished);
    $("check").disabled = !can || !ready || busy || !!unit;
    $("go").disabled = busy || !unit;
    $("go").textContent = "Install " + label;
    for (const id of ["c1", "c2", "own", "ownOff", "versions"]) $(id).disabled = busy;
  }

  async function sha256(bytes) {
    return [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function loadImage() {
    if (own) return own;
    let bytes;
    if (window.DIPMAX_FILE && FW === LvVersions[0]) bytes = Uint8Array.from(atob(window.DIPMAX_FILE), (c) => c.charCodeAt(0));
    else {
      const r = await fetch(FW.file);
      if (!r.ok) throw new Error("The firmware file could not be loaded. Reload the page and try again.");
      bytes = new Uint8Array(await r.arrayBuffer());
    }
    if (bytes.length !== FW.size || (await sha256(bytes)) !== FW.sha) throw new Error("The firmware file did not arrive whole. Reload the page and try again.");
    checkImage(bytes);
    return bytes;
  }

  async function drop() { const u = unit; unit = null; $("facts").replaceChildren(); $("regs").replaceChildren(); if (u) await u.close(); }

  async function check() {
    let port;
    say(""); finished = false; $("bar").hidden = true; $("rate").textContent = "";
    try { port = demo ? new DemoUnit({ delay: 18 }) : await navigator.serial.requestPort(); }
    catch (e) {
      if (e.name === "NotFoundError") say("No port was picked. If the list was empty, start the bootloader again and use a USB cable that carries data.");
      else say("The browser did not allow access to the port. " + e.message, "bad");
      return;
    }
    busy = true; refresh();
    const u = new Unit(port, log);
    fill(0); log(`-- check, ${label}${demo ? ", demo" : ""}`);
    try {
      const ids = port.getInfo();
      if (ids.usbVendorId === 0x1209 && ids.usbProductId === 0x0001) throw new Error(refusal({ 0xf0: 2, 0xf1: 1, 0xf2: 2, 0xf3: 0 }));
      image = await loadImage();
      try { await u.open(); }
      catch (e) { throw new Error("The port could not be opened. Close other programs that use the unit, then try again." + LINUX); }
      const id = await u.identity();
      const no = refusal(id);
      if (no) throw new Error(no);
      unit = u;
      const names = ["Device variant", "Protocol", "Hardware revision", "Firmware major, ff = bootloader", "Firmware minor"];
      $("regs").replaceChildren(...REGS.map((r, i) => {
        const row = document.createElement("tr");
        row.append(...[hex(r), names[i], hex(id[r])].map((t) => Object.assign(document.createElement("td"), { textContent: t })));
        return row;
      }));
      const facts = [own ? `${label}: built for this processor and address` : `${label}: checksum matches the file of this page`];
      if (id[0xf2] === 0) facts.push("The bootloader does not name the hardware. Check that the label on the back says LiteVNA 64");
      $("facts").replaceChildren(...facts.map((t) => Object.assign(document.createElement("li"), { textContent: t })));
      show("boot", "Blank screen: the bootloader is waiting.", true);
      say("Everything fits. Nothing has been written yet.");
    } catch (e) { await u.close(); idle(); log("-- " + e.message); say(e.message, "bad"); }
    busy = false; refresh();
  }

  async function install() {
    const u = unit, bar = $("bar");
    let lock = null;
    const began = performance.now();
    busy = true; refresh(); say("Installing. Leave the cable in and keep this page open.");
    bar.hidden = false; bar.firstElementChild.style.width = "0";
    try { lock = await navigator.wakeLock.request("screen"); } catch (e) { /* only a comfort */ }
    try {
      await u.flash(image, (n, all) => {
        const p = Math.floor((n / all) * 100);
        bar.firstElementChild.style.width = p + "%"; bar.setAttribute("aria-valuenow", p); fill(n);
        $("rate").textContent = `${hex(FLASH_START + n, 8)}  ${n} of ${all} bytes`;
        $("unitSays").textContent = `${p} % sent. The screen stays blank.`;
      });
      finished = true;
      const s = (performance.now() - began) / 1000;
      log(`-- ${image.length} bytes in ${s.toFixed(1)} s, ${(image.length / 1000 / s).toFixed(0)} kB/s`);
      if (own) { show("boot", "The unit is restarting.", true); say("Every block was confirmed, and the unit is restarting. Keep your hands off the jog while it does.", "good"); }
      else {
        show("menu", "The main menu, a few seconds later.", true);
        say(`${label} is on its way up: every block was confirmed, and the unit is restarting. Keep your hands off the jog while it does. Then look under Settings > Device > About for ${FW.name}, and calibrate before you measure.`, "good");
      }
    } catch (e) {
      show("boot", "", true); log("-- " + e.message);
      say(e.incomplete
        ? e.message + " The firmware on the unit is incomplete, but its bootloader is untouched. Switch the unit off, start the bootloader again (step 2) and repeat the install."
        : e.message, "bad");
    }
    if (lock) lock.release().catch(() => {});
    await drop();
    busy = false; refresh();
  }

  $("copy").onclick = async () => {
    try { await navigator.clipboard.writeText($("log").textContent); $("copy").textContent = "Copied"; }
    catch (e) { $("copy").textContent = "Copying was refused"; }
    setTimeout(() => { $("copy").textContent = "Copy log"; }, 2000);
  };
  $("c1").onchange = $("c2").onchange = refresh;
  $("check").onclick = check;
  $("go").onclick = install;
  $("own").onchange = async () => {
    const f = $("own").files[0];
    if (!f) return;
    await drop(); idle();
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      checkImage(bytes);
      own = bytes; label = f.name; $("ownOff").hidden = false; pick();
      say(`${f.name}: ${bytes.length} bytes, SHA-256 ${await sha256(bytes)}. Now connect and check the unit.`);
    } catch (e) { useDipMax(); say(e.message, "bad"); }
    refresh();
  };
  function useDipMax() { own = null; label = "DipMax " + FW.name; $("own").value = ""; $("ownOff").hidden = true; pick(); }

  // Version history. Another choice ends a check already made, so what gets installed is always what is marked here.
  function pick() {
    for (const r of document.getElementsByName("version")) r.checked = !own && r.value === FW.name;
    const n = LvVersions.length - SHOWN;
    olderName.textContent = `Older versions (${n})` + (!own && LvVersions.indexOf(FW) >= SHOWN ? `, chosen: ${FW.name}` : "");
    $("ver").textContent = own ? "" : FW.name;
    $("testNote").hidden = !!own || FW.state === "ok"; $("testName").textContent = FW.name;
    $("size").textContent = `${FW.file.split("/").pop()}, ${FW.size} bytes`;
    $("sha").textContent = FW.sha;
    $("dl").href = FW.file;
    $("src").href = "https://github.com/Lukemaster94/LiteVNA64-DipMax/tree/" + FW.source;
  }
  const SHOWN = 3;
  const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls, textContent: text });
  const older = el("details", "older"), olderName = el("summary", "");   // the newest three show, the rest folds out
  older.append(olderName);
  LvVersions.forEach((v, i) => {
    const row = el("label", "ver", ""), r = Object.assign(document.createElement("input"), { type: "radio", name: "version", value: v.name });
    const body = el("span", "", ""), head = el("span", "vh", "");
    head.append(el("b", "", v.name), el("span", "tag " + v.state, v.note), el("span", "vd", v.date));
    body.append(head, el("span", "vt", v.text)); row.append(r, body); (i < SHOWN ? $("versions") : older).append(row);
    r.onchange = async () => { FW = v; finished = false; $("bar").hidden = true; $("rate").textContent = ""; fill(0); useDipMax(); await drop(); idle(); say(""); refresh(); };
  });
  if (LvVersions.length > SHOWN) $("versions").append(older);
  $("ownOff").onclick = async () => { await drop(); idle(); useDipMax(); say(""); refresh(); };
  addEventListener("beforeunload", (e) => { if (busy && !demo) e.preventDefault(); });
  if (!demo && can) navigator.serial.addEventListener("disconnect", async () => {
    if (!unit || busy) return;
    await drop(); idle(); say("The unit was unplugged. Start the bootloader again and repeat the check."); refresh();
  });

  // Live control. Versions before max53 only show their screen: then a new picture is asked for again and again.
  const { Console, Remote, controls } = LvMonitor;
  const screen = $("screen").getContext("2d");
  let watching = null;
  const tell = (text, bad) => { $("monMsg").textContent = text; $("monMsg").className = bad ? "bad" : ""; };
  const watch = (on) => { $("mon").textContent = on ? "Disconnect" : "Connect the unit"; $("led").classList.toggle("on", on); };
  const operate = (on) => { $("desk").classList.toggle("can", on); for (const id of ["ml", "mp", "mr", "mb"]) $(id).disabled = !on; };

  // The pretend unit runs the program of "Try DipMax here"
  async function demoUnit() {
    const bytes = window.DIPMAX_WASM ? Uint8Array.from(atob(window.DIPMAX_WASM), (c) => c.charCodeAt(0)) : await (await fetch("demo.wasm")).arrayBuffer();
    return new DemoUnit.Console(LvDemo.load(await WebAssembly.compile(bytes), () => {}), new URLSearchParams(location.search).get("demo") === "old");
  }

  async function monitor() {
    if (watching) { watching.stop = true; if (watching.remote) watching.remote.end(); $("monInfo").textContent = "Disconnecting"; return; }
    let port;
    tell("");
    try { port = demo ? await demoUnit() : await navigator.serial.requestPort({ filters: [{ usbVendorId: 0x1209, usbProductId: 0x0001 }] }); }
    catch (e) { tell(e.name === "NotFoundError" ? "No unit was picked. Switch it on normally, without the jog, and wait for the main menu." : e.message, e.name !== "NotFoundError"); return; }
    const me = watching = { stop: false }, u = new Unit(port), tag = demo ? "Demo" : "Live";
    const c = new Console(u, (w) => { screen.putImageData(new ImageData(w.rgba, w.w, w.h), w.x, w.y); $("save").disabled = false; }, () => { if (me.remote) me.remote.refresh(); });
    watch(true); $("monInfo").textContent = "Waiting for the unit";
    try {
      try { await u.open(); } catch (e) { throw new Error("The port could not be opened. Close other programs that use the unit, then try again." + LINUX); }
      let version = await c.ask("version");
      if (!version.includes("Dip")) version = await c.ask("version");   // another program may have left a line half typed
      if (!/Dip(Max|Stick)/.test(version)) throw new Error("This unit does not answer like DipMax.");
      const name = (/\bmax\d+/.exec(version) || ["this version"])[0], remote = new Remote(c);
      if (await remote.begin()) {
        me.remote = remote; if (me.stop) remote.end();
        operate(true); $("monInfo").textContent = `${tag}, ${name}. Click the screen or use the jog`;
        await remote.run();
      } else {
        tell(`${name} only shows its screen here. To operate the unit from this page, it needs max53 or newer.`);
        while (!me.stop) {
          const began = performance.now();
          await c.ask("capture");
          $("monInfo").textContent = `${tag}, ${name}, picture took ${((performance.now() - began) / 1000).toFixed(1)} s`;
          for (let i = 0; i < 7 && !me.stop; i++) await new Promise((r) => setTimeout(r, 100));   // leaves the unit time to measure
        }
      }
      tell("Disconnected. The last picture stays.");
    } catch (e) { tell(e.message, true); }
    operate(false);
    await u.close();
    watching = null; watch(false); $("monInfo").textContent = "Not connected";
  }
  $("mon").onclick = monitor;
  $("mon").disabled = !can;
  operate(false);
  controls($("screen"), { left: "ml", right: "mr", push: "mp", back: "mb" }, (what, repeat, x, y) => {
    if (!watching || !watching.remote) return null;                    // not connected: the keys stay the page's
    if (watching.remote.send(what === "tap" ? `tap ${x} ${y}` : "jog " + what, repeat) && what === "tap") {
      const p = $("ping"); p.style.left = 13.453 + 71.749 * x / LvMonitor.W + "%"; p.style.top = 19.75 + 60 * y / LvMonitor.H + "%";
      p.classList.remove("go"); void p.offsetWidth; p.classList.add("go");             // the unit answers a moment later: show that the tap counted
    }
  });
  $("save").hidden = !!window.DIPMAX_DEMO;
  $("save").onclick = () => $("screen").toBlob((b) => {
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(b), download: "dipmax-screen.png" });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  { const first = [...document.images].find((i) => i.dataset.name === "menu"); first.decode().then(() => { if (!watching) screen.drawImage(first, 0, 0); }).catch(() => {}); }

  pick();
  $("kb").textContent = `${FW.name}, ${(FW.size / 1000).toFixed(0)} kB`;
  $("demoNote").hidden = !demo;
  $("demoLink").hidden = demo;
  $("noSerial").hidden = can;
  idle(); refresh();
  if (demo) monitor();
}
