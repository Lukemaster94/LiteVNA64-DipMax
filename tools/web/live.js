// The page's live control against DipMax's own code, built for the PC by unit.sh. Not a real unit: USB and measuring are made up.
const path = require("path"), as = require("assert"), { spawn } = require("child_process");
const M = require(path.join(__dirname, "../../docs/monitor.js")), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const W = 320, H = 480;

class Firmware {
  constructor(file) {
    this.p = spawn(file, { env: { ...process.env, ASAN_OPTIONS: "detect_leaks=0" } }); this.err = "";
    this.p.stdout.on("data", (b) => { this.bytes = (this.bytes || 0) + b.length; if (!this.deaf) this.onData(b); });
    this.p.stderr.on("data", (b) => { this.err += b; });
    this.p.on("exit", () => { this.lost = true; if (this.onLost) this.onLost(); });
  }
  async write(b) { this.p.stdin.write(b); }
}
(async () => {
  const u = new Firmware(process.argv[2]), fb = Buffer.alloc(W * H * 4); let windows = 0, damaged = 0;
  const c = new M.Console(u, (w) => { windows++; for (let y = 0; y < w.h; y++) fb.set(w.rgba.subarray(y * w.w * 4, (y + 1) * w.w * 4), ((w.y + y) * W + w.x) * 4); }, () => damaged++);
  as((await c.ask("version")).includes("DipMax"));
  const r = new M.Remote(c);
  as(await r.begin(20)); await sleep(300);
  as(windows >= 30, "no whole picture");
  const running = r.run(), pic = () => Buffer.from(fb);
  // Sends a press and says how long it took until the picture changed
  const press = async (line, wait = 3000) => { const was = pic(), t = Date.now(); as(r.send(line)); while (Date.now() - t < wait) { await sleep(5); if (!was.equals(fb)) { const ms = Date.now() - t; await sleep(150); return ms; } } throw new Error("nothing changed after " + line); };
  const same = async (line) => { const was = pic(); as(r.send(line)); await sleep(400); as(was.equals(fb), line + " changed the picture"); };
  await press("jog push"); await sleep(300);                                                                // the very first start asks for the country
  const menu = pic();
  await press("jog right"); await press("jog left"); as(pic().equals(menu), "right and left do not cancel out");
  await press("tap 60 15"); await press("jog back"); as(pic().equals(menu), "help and back again");          // the title opens the help
  await press("jog push"); await sleep(200); as(!pic().equals(menu));                                       // the first row
  for (let i = 0; i < 3; i++) { r.send("jog back"); await sleep(300); }
  // Calibrate the HF range with the made-up kit, all from here
  const settle = async () => { for (let last = -1; last !== windows || r.queue.length;) { last = windows; await sleep(400); } };
  r.send("pace 1"); r.send("tap 100 290"); r.send("tap 100 95"); await settle();
  for (const part of [1, 2, 3]) { r.send("part " + part); await press("tap 60 462"); await settle(); }
  await press("jog push").catch(() => {}); await settle();
  r.send("part 0"); r.send("pace 20");
  for (let i = 0; i < 4; i++) { r.send("jog back"); await sleep(300); }
  // Antenna Check on 20 m: a reading, HOLD, and presses in the middle of a sweep of 4 s
  await press("tap 100 50"); await press("tap 100 85"); await press("tap 100 243"); await sleep(1500);
  const lag = [];
  for (let i = 0; i < 4; i++) { lag.push(await press("tap 100 278")); await sleep(130 * i); }                 // MODE
  as(Math.max(...lag) < 600, "a press waits for the sweep: " + lag);
  await sleep(4500); await press("tap 30 462"); await sleep(4500); const held = pic(); await sleep(4500); as(held.equals(fb), "HOLD does not hold"); await press("tap 30 462");
  console.log(`ok: calibrated and measured from the page, presses during a sweep show after ${Math.min(...lag)} to ${Math.max(...lag)} ms on the PC`);
  // Touch calibration: a tap from here is no touch, the jog leaves it. Then taps and the jog with the screen and the jog turned round
  await press("tap 280 462");
  await press("tap 100 405"); await press("tap 100 40"); const list = pic();
  await press("tap 100 192"); await same("tap 40 60"); await press("jog left"); as(!pic().equals(list));
  for (const y of [116, 154]) {                                                                               // Screen, Jog direction
    await press("tap 100 " + y); await press("tap 100 78"); const at2 = pic();                                // Brightness is the row marked now
    await press("jog right"); await press("jog left"); as(pic().equals(at2)); await press("jog left"); await press("jog right"); as(pic().equals(at2), "the jog runs the wrong way");
  }
  // Bad lines are refused and change nothing
  for (const bad of ["tap 320 10", "tap 10", "tap 5 -1", "tap 1 2 3", "tap x y", "jog", "jog up"]) await same(bad);
  as.equal(damaged, 0);
  r.end(); await running;
  const quiet = windows; await sleep(1500); as.equal(windows, quiet, "goes on sending after `live off`");
  // Somebody who just leaves: the unit stops sending by itself, and a new visitor gets a whole picture
  await c.ask("live on"); await sleep(300); await sleep(5500); const left = u.bytes; await c.ask("jog right"); await sleep(400); as(u.bytes - left < 50, "still sending 5 s after the last word");
  windows = 0; await c.ask("live"); await sleep(400); as(windows >= 30, "no whole picture for a new visitor");
  // `capture` and `live` together: the same picture, and the live one goes on
  const live = pic(); await c.ask("capture"); await sleep(200); as(live.equals(fb), "capture shows something else"); windows = 0; await c.ask("jog left"); await sleep(400); as(windows > 0, "capture ended the live picture");
  as.equal(damaged, 0); as.equal(u.err, "");
  u.p.kill(); console.log("ok: live control on the firmware code");
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
