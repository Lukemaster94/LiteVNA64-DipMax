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
| `vna_modules/dt_gfx.c`, `dt_fonts.c`, `dt_lang.inc` | Drawing, fonts, German texts |
| `tools/sim/` | Runs the real UI code on a PC with a simulated antenna, touch and card |

A reading goes: signal source and sampling (`aether/vna.c`) > `board.c` > calibration (`dipstick.c`) >
evaluation (`dt_analyzer.c`, `dt_ui.c`) > model > screen (`dt_screens.c`).

## Flash

| Address | Content |
|---|---|
| 0x08000000 | Zeenko's bootloader, never written |
| 0x08004000 | DipMax. Must end 4 KB below 0x08040000 |
| 0x08050000 and up | Settings and calibrations |

The other folders (`NANOVNA_*`, `ChibiOS`, `Makefile` and so on) come from the original project and
are not built here. Details: [LITEVNA64/README.md](LITEVNA64/README.md).
