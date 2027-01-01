# LiteVNA64 DipMax

<a href="https://lukemaster94.github.io/LiteVNA64-DipMax/#install"><img src="doc/dipmax/install-button.png" width="420" alt="Install in your browser"></a>

Unofficial, maxed-out [DipStick](https://github.com/HamRadioDude/NanoVNA-DipStick)
firmware for the **LiteVNA 64** (4" touch screen), by
[Lukemaster94](https://github.com/Lukemaster94).

DipStick turns the analyzer into an antenna tester: pick a band, read one big
number. DipMax is my own version of it, with everything I wanted to have on the
unit. Free, open source, for anyone who feels like trying it.

| Main menu | Antenna Check | Scan Bands | More Tools |
|---|---|---|---|
| ![Main menu](doc/dipmax/menu.png) | ![Antenna Check](doc/dipmax/check.png) | ![Scan Bands](doc/dipmax/scan.png) | ![More Tools](doc/dipmax/advanced.png) |

*Pictures from the PC simulator, with made-up readings.*

**[Try it in your browser](https://lukemaster94.github.io/LiteVNA64-DipMax/#try)**: DipMax's own screens and menus, with made-up readings.
No unit needed.

> **Not the official DipStick.** DipMax is not made, tested or supported by Dude
> Tested. Please report DipMax bugs [here](../../issues), never to the original
> project. For the official firmware, go to
> [HamRadioDude/NanoVNA-DipStick](https://github.com/HamRadioDude/NanoVNA-DipStick).

## DipMax or the original DipStick?

Compared with DipStick for the LiteVNA 64 as of 30 December 2026.

| | Original DipStick | DipMax |
|---|---|---|
| **Highest frequency** | 3 GHz in 2.0, 6.3 GHz in 2.1 test 3 | 6.3 GHz |
| **Antenna, chart, cable and PORT 2 screens** | Yes | Yes |
| **Extra tools** | - | Radio Services, Resonance List, Antenna Calculator, Find Cable Fault, Coil / Capacitor |
| **While measuring** | - | HOLD, a second marker, averaging, port extension |
| **microSD card** | Not used | Backups, several calibration sets, screenshots, results |
| **A reading that is too strong** (clipped) | Used as it is | Measured again with less gain |
| **Color themes** | Five, with DAY and CB SAFE for color-blind users | Three: PURPLE, NIGHT, PHOSPHOR |
| **Processor clock** | 48 MHz | 96 MHz |
| **Tested on** | 2.0: three units. 2.1 test 3: in testing | One unit, a 64-0.3.3 |
| **Made by** | Dude Tested and many contributors | One person, as a hobby |

**Take the original** if you want the version more people have tested, need the DAY or
CB SAFE theme, or have a 64-0.3, 64-0.3.1 or 64-0.3.2 and do not want to be the first to
try. [Get it here](https://github.com/HamRadioDude/NanoVNA-DipStick).

**Take DipMax** if you want the extra tools and the microSD card, and can live with
something that may still have bugs. You can switch between the two at any time. Both are
installed the same way, but calibrate again after a change.

## Read this before you flash

- **Tested on one unit only**, labelled 64-0.3.3. On other hardware versions (64-0.3,
  64-0.3.1, 64-0.3.2) no test is known yet. The version is on the label on the back.
- **It runs the processor at 96 MHz**, where the official DipStick uses 48 MHz. That is
  well inside the chip's 240 MHz limit, but it has not been tried on other units.
- **Going back to the stock firmware may need an older stock file.** Stock v1.4.10 worked
  on a 64-0.3 and a 64-0.3.3, and stayed blank on a 64-0.3.1. Before you flash, get the
  stock file from 28 February 2022 as well.
  [Details](LITEVNA64/README.md#going-back-to-the-stock-firmware)
- **LiteVNA 64 only.** Not for the LiteVNA 62 or 67, and not for any NanoVNA. Check the
  label on the back. The [dry run](#install) also shows a `hardware revision`, an internal
  number: `0x02` fits, and `0x00` only means that the bootloader does not name it (a
  64-0.3.3 answers that). With any other number, do not install.
- **Calibrate first.** There are no factory calibrations in it.
- It is a hobby project without any warranty, and not a certified instrument.

**Known limits**

- Below 1.5 MHz nothing has been checked on a unit yet.
- After the THRU step, check that Loss / Gain reads close to 0 dB with the same cable. If
  the step says CLIPPED OR WEAK READING, check the cable and measure again.
- Find Cable Fault has not been tried with a long cable.

## What is in it

**Measuring**
- Antenna Check, Scan Bands, Tune Mode, SWR, Smith and R + jX charts
- Scan Bands over all bands, your Favourites or one list
- Bands from 2200 m to 5.8 GHz, by list or by frequency, plus a custom range you type yourself, 50 kHz to 6.3 GHz
- Averaging over 2, 4 or 8 sweeps, HOLD, port extension, 50 or 75 ohm reference

**Antenna questions**
- Radio Services: LoRa and mesh, smart home, voice radio, broadcast and more, by country
- Resonance List: where the antenna is resonant, with R and SWR
- Antenna Calculator: wire lengths for a frequency

**Cables and parts**
- Cable length and loss, coax impedance, Find Cable Fault
- Coil / Capacitor: what a part is worth
- Loss / Gain, Filter Check and Choke Check through PORT 2

**On the computer**
- [Live control](https://lukemaster94.github.io/LiteVNA64-DipMax/#monitor): see and operate the unit on the web page, over USB. Needs max53 or
  newer, which the web page installs. Older versions only show their screen

**On the unit**
- Screenshots, results and backups on the microSD card, several calibration sets
- Themes PURPLE, NIGHT and PHOSPHOR

## Install

Read [this](#read-this-before-you-flash) first. Both ways send the firmware to the unit's own bootloader.

### From the browser

Open **<https://lukemaster94.github.io/LiteVNA64-DipMax/>** on a computer in a current Chrome, Edge or Firefox
and follow the steps. Nothing to download or install. On Linux your account must be in the group `dialout`.

The page has a version history to pick from, back to max48, and you can switch between them at any time. It starts with
max57, which runs on one real unit (64-0.3.3). There the LOAD reads SWR 1.0 to 1.1 on 40 m, 2 m and 70 cm.
Before you go from max57 back to an older version, take the bands that are new in max57 out of your Favourites: the
older ones do not know them.

### With Python

You need Python 3 with `pyserial` (`pip install pyserial`) and a USB cable.

1. Download the `.bin` from [Releases](../../releases), or [build it](#build).
   Keep the stock firmware file for your unit at hand as well.
   The flash tool is not in the release: get this repository too (green **Code** button >
   **Download ZIP**), unzip it and put the `.bin` in the folder this README is in. Run the
   commands below from there.
2. Switch the unit on with the jog pressed in. The screen stays blank: that is the
   bootloader.
3. Find the port (`COM12` below, `/dev/ttyACM0` on Linux) and send the file. The dry
   run only checks:
   ```
   python LITEVNA64/lv_flash.py flash --port COM12 --file LiteVNA64_DipMax-max57.bin --dry-run
   python LITEVNA64/lv_flash.py flash --port COM12 --file LiteVNA64_DipMax-max57.bin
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
[doc/ARCHITECTURE.md](doc/ARCHITECTURE.md).

## DipMax and DipStick

I keep contributing to the original. What is useful for everyone goes there as a
pull request, and changes from there come into DipMax from time to time.

Only the LiteVNA 64 build is in this repository. The builds for other analyzers are
in the original project, and in the history here.

## Credits

DipMax is made by [Lukemaster94](https://github.com/Lukemaster94). It stands on the
work of others:

- **[DipStick](https://github.com/HamRadioDude/NanoVNA-DipStick)** by Dude Tested and
  Friends. To say thanks: [Buy Me a Coffee](https://buymeacoffee.com/hamradiodude)
- **eriksalo**, who brought DipStick to the LiteVNA 64, and **zentrog, pakar, BUSHA,
  apirkle, Target0815, bburkett52, larsm71-beep and haplm**, who fixed, tested and reported on it
- **[AetherVNA](https://github.com/aethersdr/AetherVNA)** by the AetherSDR project, the
  hardware layer
- **[NanoVNA-D](https://github.com/DiSlord/NanoVNA-D)** by DiSlord, from the original
  [NanoVNA](https://github.com/ttrftech/NanoVNA) by edy555

Everyone else who helped with DipStick, and every part with its licence, is listed in
[doc/CREDITS.md](doc/CREDITS.md). On the unit, the names are
under Settings > Device > About.

Licence: [GPL v3](LICENSE) or later. Not affiliated with Zeenko.
