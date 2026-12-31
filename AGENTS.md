# Rules for working on DipMax

DipMax is an unofficial version of DipStick for the LiteVNA 64. `main` here is DipMax.
Contributions to the original are made from the separate fork, never from this repository.

## Build and test

- Firmware: `sh LITEVNA64/compile.sh` (needs `arm-none-eabi-gcc`). It must build without warnings.
- Simulator: the exact commands are in `.github/workflows/ci.yml`. Both runs must end with `ALL PASSED`.
- The simulator does not prove that something works on the unit. Say which of the two was tested.

## Rules

- Files for other analyzers were removed on purpose. When a change from the original touches one, leave the file out.
  Do not strip their `#if` branches from the shared files: that would make every merge harder.
- Put changes that are only for this unit under `DT_LITEVNA`, so the shared files stay easy to merge with the original.
- The image must end 4 KB below 0x08040000 (`LITEVNA64/link.ld` checks it). Never relax that limit: a longer file did not arrive whole on a unit.
- Never write below 0x08004000 (Zeenko's bootloader).
- Do not change the layout of saved settings or calibrations without a new version check.
- DipMax is in English only. Do not add a second language: the flash has no room for it.
- Keep every copyright header and credit. Never present DipMax as official.

## New version

The number is in three places: `VERSION` in `LITEVNA64/compile.sh`, `DT_LITEVNA_VERSION` in
`vna_modules/dt_ui.c` and the check in `tools/sim/dt_sim.c`. Update the file name in both READMEs too.

## Web page

`docs/` is the page at <https://lukemaster94.github.io/LiteVNA64-DipMax/>. A push to `main` puts it online at once,
so test first: `python3 tools/web/test.py` must end with `ok: live control on the firmware code`. That proves nothing about a real unit.

For a new version:

1. Put exactly the built file in `docs/firmware/`. The older ones stay, they are the version history.
2. Add it at the top of `docs/versions.js`, with its honest test state. The first entry is the one chosen at the start.
   Update the "last tested version" and the download link in `docs/index.html`.
3. Rebuild the demo: `sh tools/web/demo.sh` (needs `pip install ziglang`).
4. Run the test.

- The live control uses the console commands `live`, `tap`, `jog` and `capture`. Keep their text format, or change `docs/monitor.js` with it.
- Once the page has installed DipMax on a real unit, remove the "only with a pretend unit" notes on the page and in both READMEs.
- The page installs max53 although it is not released. Once it has run on a real unit: remove the test version notes from the page and both READMEs. Once it is released: change the file names in the READMEs from max50.

More: [ARCHITECTURE.md](doc/ARCHITECTURE.md), [DESIGN_SYSTEM.md](doc/DESIGN_SYSTEM.md).
