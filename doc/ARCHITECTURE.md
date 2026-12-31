# How DipMax is put together

| Part | What it does |
|---|---|
| `LITEVNA64/aether/` | Hardware layer from AetherVNA: start-up, USB, signal sources, sampling, screen driver |
| `LITEVNA64/board.c` | The bridge to that layer: one raw reading, jog, touch, battery, flash |
| `LITEVNA64/dipstick.c` | Sweeps, calibration, storage and input, in the form the DipStick screens expect |
| `LITEVNA64/sd.c`, `bmp.c`, `shot.c` | microSD card and screenshots, with `FatFs/` |
| `LITEVNA64/console.c` | USB console |
| `LITEVNA64/lv_flash.py` | Sends a firmware file through the bootloader |
| `vna_modules/dt_ui.c` | What the unit does: views, keys, measurements. Fills the model |
| `vna_modules/dt_analyzer.c` | The calculations behind the readings |
| `vna_modules/dt_screens.c` | Draws the model. Knows nothing about the hardware |
| `vna_modules/dt_gfx.c`, `dt_fonts.c` | Drawing, fonts |
| `tools/sim/` | Runs the real UI code on a PC with a simulated antenna, touch and card |
| `docs/` | The web page (GitHub Pages): installer, demo, live control |
| `tools/web/` | Builds the demo and pictures for the page, and tests it |

A reading goes: signal source and sampling (`aether/vna.c`) > `board.c` > calibration (`dipstick.c`) >
evaluation (`dt_analyzer.c`, `dt_ui.c`) > model > screen (`dt_screens.c`).

## The web page

Plain HTML, CSS and JavaScript in `docs/`, with no build step and nothing loaded from other sites. Every push to `main` puts it
online at <https://lukemaster94.github.io/LiteVNA64-DipMax/>.

| File | What it does |
|---|---|
| `flasher.js` | Checks a firmware file and sends it through the bootloader over Web Serial, as `lv_flash.py` does |
| `monitor.js` | Live control: draws the picture the console command `live` sends, and sends `tap` and `jog`. Falls back to `capture` with versions before max53 |
| `demo.js`, `demo.wasm` | "Try DipMax here": the real UI code and the simulator's made-up world, built from `tools/web/demo.c` |
| `demo-unit.js` | A pretend unit for the install demo and the tests |
| `versions.js` | The version history: what each version changed, its test state, size and SHA-256 |
| `app.js` | Buttons and texts |
| `firmware/` | One file for each version in the history |

`python3 tools/web/test.py` checks that the page sends exactly the bytes `lv_flash.py` sends, that it refuses
wrong files and units, and that the demo works. The live control is tried on DipMax's own code, built for the PC
(`tools/web/unit.c`, Linux with gcc). It needs Python 3 and Node.js, but no unit.

## Flash

| Address | Content |
|---|---|
| 0x08000000 | Zeenko's bootloader, never written |
| 0x08004000 | DipMax. Must end 4 KB below 0x08040000 |
| 0x08050000 and up | Settings and calibrations |

## Shared with the original

`vna_modules/` and `FatFs/` keep the original project's paths, so its fixes still merge. Its files for
other analyzers are not in this repository. Its credits and licences are in [CREDITS.md](CREDITS.md).

More technical details: [LITEVNA64/README.md](../LITEVNA64/README.md).
