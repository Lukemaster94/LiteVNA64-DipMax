# Rules for working on DipMax

DipMax is an unofficial version of DipStick for the LiteVNA 64. `main` here is DipMax.
Contributions to the original are made from the separate fork, never from this repository.

## Build and test

- Firmware: `sh LITEVNA64/compile.sh` (needs `arm-none-eabi-gcc`). It must build without warnings.
- Simulator: the exact commands are in `.github/workflows/ci.yml`. Both runs must end with `ALL PASSED`.
- The simulator does not prove that something works on the unit. Say which of the two was tested.

## Rules

- Put changes that are only for this unit under `DT_LITEVNA`, so the shared files stay easy to merge with the original.
- The image must end 4 KB below 0x08040000 (`LITEVNA64/link.ld` checks it). Never relax that limit: a longer file did not arrive whole on a unit.
- Never write below 0x08004000 (Zeenko's bootloader).
- Do not change the layout of saved settings or calibrations without a new version check.
- DipMax is in English only. Do not add a second language: the flash has no room for it.
- Keep every copyright header and credit. Never present DipMax as official.

## New version

The number is in three places: `VERSION` in `LITEVNA64/compile.sh`, `DT_LITEVNA_VERSION` in
`vna_modules/dt_ui.c` and the check in `tools/sim/dt_sim.c`. Update the file name in both READMEs too.

The browser installer is `docs/` (GitHub Pages). After a release, put exactly the released, tested file in
`docs/firmware/`, remove the old one, and update `FW` in `docs/app.js` and the version links in
`docs/index.html`. Then run `python3 tools/web/test.py`.
The page's "Try it" section is the real interface as WebAssembly: run `sh tools/web/demo.sh` for the released version.
Its live monitor reads the console command `capture`: keep that text format, or change `docs/monitor.js` with it.

More: [ARCHITECTURE.md](ARCHITECTURE.md), [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).
