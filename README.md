# LiteVNA64 DipMax

Unofficial, maxed-out [DipStick](https://github.com/HamRadioDude/NanoVNA-DipStick)
firmware for the **LiteVNA 64** (4" touch screen).

DipStick turns the analyzer into an antenna tester: pick a band, read one big
number. DipMax is my own version of it, with everything I wanted to have on the
unit. Free, open source, for anyone who feels like trying it.

| Main menu | Antenna Check | Scan Bands | Advanced |
|---|---|---|---|
| ![Main menu](doc/dipmax/menu.png) | ![Antenna Check](doc/dipmax/check.png) | ![Scan Bands](doc/dipmax/scan.png) | ![Advanced](doc/dipmax/advanced.png) |

*Pictures from the PC simulator, with made-up readings.*

> **Not the official DipStick.** DipMax is not made, tested or supported by Dude
> Tested. Please report DipMax bugs [here](../../issues), never to the original
> project. For the official firmware, go to
> [HamRadioDude/NanoVNA-DipStick](https://github.com/HamRadioDude/NanoVNA-DipStick).

## Read this before you flash

- **Tested on one unit only**, labelled 64-0.3.3. On other hardware versions (64-0.3,
  64-0.3.1, 64-0.3.2) no test is known yet. The version is on the label on the back.
- **It runs the processor at 96 MHz**, where the official DipStick uses 48 MHz. That is
  well inside the chip's 240 MHz limit, but it has not been tried on other units.
- **Going back to the stock firmware may need an older stock file.** Stock v1.4.10 worked
  on a 64-0.3 and a 64-0.3.3, and stayed blank on a 64-0.3.1. Before you flash, get the
  stock file from 28 February 2022 as well.
  [Details](LITEVNA64/README.md#going-back-to-the-stock-firmware)
- **LiteVNA 64 only**, hardware revision 2. Not for the LiteVNA 62 or 67, and not
  for any NanoVNA.
- **Calibrate first.** There are no factory calibrations in it.
- It is a hobby project without any warranty, and not a certified instrument.

**Known limits**

- The THRU step does not warn when a reading was clipped, weak or missing. Check
  afterwards that Loss / Gain reads close to 0 dB with the same cable.
- Find Cable Fault has not been tried with a long cable.
- In German, a few texts are still in English.

## What is in it

**Measuring**
- Antenna Check, Scan Bands, Tune Mode, SWR, Smith and R + jX charts
- Bands from 160 m to 5.8 GHz, plus a custom range you type yourself, up to 6.3 GHz
- Averaging over 2, 4 or 8 sweeps, HOLD, port extension, 50 or 75 ohm reference

**Antenna questions**
- Radio Services: LoRa and mesh, smart home, voice radio, broadcast and more, by country
- Resonance List: where the antenna is resonant, with R and SWR
- Antenna Calculator: wire lengths for a frequency

**Cables and parts**
- Cable length and loss, coax impedance, Find Cable Fault
- Coil / Capacitor: what a part is worth
- Loss / Gain, Filter Check and Choke Check through PORT 2

**On the unit**
- Screenshots, results and backups on the microSD card, several calibration sets
- English and German, themes PURPLE, NIGHT and PHOSPHOR

## Install

You need Python 3 with `pyserial` (`pip install pyserial`) and a USB cable.

1. Download the `.bin` from [Releases](../../releases), or [build it](#build).
   Keep the stock firmware file for your unit at hand as well.
2. Switch the unit on with the jog pressed in. The screen stays blank: that is the
   bootloader.
3. Find the port (`COM12` below, `/dev/ttyACM0` on Linux) and send the file. The dry
   run only checks:
   ```
   python LITEVNA64/lv_flash.py flash --port COM12 --file LiteVNA64_DipMax-max46.bin --dry-run
   python LITEVNA64/lv_flash.py flash --port COM12 --file LiteVNA64_DipMax-max46.bin
   ```
4. The unit restarts into DipMax. Keep your hands off the jog while it does.
5. Calibrate, then measure.

If something goes wrong: [LITEVNA64/README.md](LITEVNA64/README.md#if-something-goes-wrong).

## Build

Needs only `arm-none-eabi-gcc`:

```
sh LITEVNA64/compile.sh
```

The file lands in `LITEVNA64/build/`. How the code is put together:
[ARCHITECTURE.md](ARCHITECTURE.md).

## DipMax and DipStick

I keep contributing to the original. What is useful for everyone goes there as a
pull request, and changes from there come into DipMax from time to time.

This repository carries the original's whole history and source, including the
builds for other analyzers. Only the LiteVNA 64 build is maintained here.

## Credits

DipMax stands on the work of others:

- **[DipStick](https://github.com/HamRadioDude/NanoVNA-DipStick)** by Dude Tested and
  Friends. To say thanks: [Buy Me a Coffee](https://buymeacoffee.com/hamradiodude)
- **eriksalo**, who brought DipStick to the LiteVNA 64
- **[AetherVNA](https://github.com/aethersdr/AetherVNA)** by the AetherSDR project, the
  hardware layer
- **[NanoVNA-D](https://github.com/DiSlord/NanoVNA-D)** by DiSlord, from the original
  [NanoVNA](https://github.com/ttrftech/NanoVNA) by edy555

Everyone who helped, and every part with its licence, is listed in
[README-DipStick.md](README-DipStick.md#credits-and-licenses).

Licence: [GPL v3](LICENSE) or later. Not affiliated with Zeenko.

---

**Auf Deutsch:** DipMax ist meine eigene, inoffizielle DipStick-Version für das
LiteVNA 64. Das Gerät lässt sich auf Deutsch umstellen: *Settings > Display and
controls > Language*. **Achtung:** Getestet ist DipMax nur auf einem Gerät mit
Hardware 64-0.3.3. Der Weg zurück zur Original-Firmware 1.4.10 hat auf einem 64-0.3.1 nicht
geklappt: Halte dort die ältere Datei vom 28.02.2022 bereit. Fehler bitte [hier melden](../../issues),
nicht beim Original.
