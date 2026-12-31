> **These are the credits and licences of the original project, [HamRadioDude/NanoVNA-DipStick](https://github.com/HamRadioDude/NanoVNA-DipStick), kept here because DipMax is built on it.**
> They cover every analyzer DipStick runs on. DipMax carries only the LiteVNA 64 part. "Here", releases and issue numbers mean the original project.

# Credits and licenses

- Firmware: GPL v3 or later, same as NanoVNA-D. See the source headers.
- NanoVNA-D by DiSlord; original NanoVNA by edy555 (ttrftech).
- Power-on band and CB / 23cm presets: ideas from
  [NanoAnalyzer](https://github.com/pcpackrat/NanoAnalyzer) by pcpackrat.

### Contributors

Thank you to everyone who has tested, reported and built DipStick.

**Code and documents**

- **whelgeson**: the coax list and custom velocity factor in Cable Check
  (PR #8), the dfu-util fix for "Operation exceeds memory limits" (issue #7), and
  Antenna Check MODE targets with ITU region band plans (PR #12).
- **ukbodypilot**: the NanoVNA V2_2 port, the `DT_V2` build option (PR #14) and
  a port's own port picture (PR #21); and the same port brought into its own
  folder here, run on his unit (PR #225).
- **ruchirguitar**: on Lite, HF Overview (PR #43), hold the jog to keep moving
  (PR #41), the Power on setting (PR #42) and the hidden-row tap fix (PR #39);
  and USB screenshots that came out scrambled in portrait (PR #40).
- **raveofthewaves**: the calibration-screen overflow, found by running the
  simulators under sanitizers (PR #38); Lite's test and size tools (PR #58),
  smaller build (PR #59) and faster text drawing (PR #61); `touchcal` and
  `touchtest` over USB (PR #60); the `capture` hang reports (issue #80); and
  the project's housekeeping: current build actions pinned to exact versions,
  the storage tests run under sanitizers, pinned Python tools and the testing
  guide in CONTRIBUTING (PRs #171, #172, #222, #234 to #237).
- **olibob**: the NanoVNA-F V2 build for Rev.C units (PR #47) and the call sign
  on its main menu (PR #55), both run on a Rev.C unit.
- **tanganyika**: the UK 60m allocation for ITU Region 1 (PR #78), the main
  menu's missing Coax Test note (PR #75), and one dfu-util section for every
  system, with Linux steps (PR #81). In DT-2.0: 8 KB of memory freed on the
  H4 (PR #224), the resonance marks on the Smith and R + jX charts, and Choke
  Check on 6m and 2m with the lead readings that take the test leads out of
  the result (from PR #76; a JIG key in DT-2.0, part of MEASURE from DT-2.01).
- **Specter242**: the fix for PC programs freezing the H4 (pull request #35),
  the board name that lets NanoVNA-Saver sweep Lite to 1.5 GHz (PR #36), and the
  time limit on waiting for a touch to lift (from pull request #37).
- **pid1**: on Lite, the Settings submenu (PR #98) and list keys that move a
  page at a time (PR #96); finding, tracing and testing the `touch` and
  `release` hang (issue #93); hardware runs of Lite 0.13 and 0.14; and install
  and build fixes in this README (PRs #91, #92).
- **bazatheman0, rioent, R1ch1e-Lee, N7SIX, Flying-Pit, dylanmc**: ran the original
  NanoVNA-F hardware check and the first DipStick build for it on their own units,
  within hours, with photos and comparisons (issue #52).
- **chevybowtie**: ADS-B 978 and 1090 in Antenna Check, in the F V2 build from
  V0.17 (from pull request #104).
- **qetuo**: testing and issue reports (band arrows into uncalibrated bands,
  button outlines on the dark themes, SWR at target as the main reading,
  23cm calibration check) and generator chip research (PR #6).

- **KJ5HST**: a review of the H4 build by reading, simulating and testing on a
  4.4_ZK (issues #120 to #130), and the fixes that came from it, now in the
  DT-1.17 test builds: "This band only" picks a slot that does not overwrite
  another band's calibration and asks before replacing one (PR #140), band
  names in the calibration list, and the factory calibration kept through an
  install. In DT-2.0: the two-part layout that made room for it (issue #147),
  first tried on his own H4, the fixes for "No load" flickering, for band
  calibrations taking turns in one slot, for BACK before a band is chosen and
  for "Measuring..." after a PC program, and the THRU step's note (PR #306).
  Found, fixed and bench-tested in the last day before the release: Choke
  Check rows in orange for no reason (PR #330), Filter Check showing another
  band's result (PR #331), "No load" on every band straight after an update
  (PR #329) and Firmware update hanging about one time in ten (PR #332).
- **romeo-echo-mike**: the automatic build for the NanoVNA-F V2, V3 and
  NanoVNA-F (PR #169), and a series of NanoVNA-F V2 measurement and calibration
  fixes under review (PRs #161 to #205). The Tune Mode fix in DT-2.0, for a
  frequency that no calibration covers, comes from his PR #165.
- **slagathor34**: NanoVNA-F V2 Rev.D start-up hardening and synthesizer start
  fixes (PRs #153, #154), the Saved Results label overrun (PR #152), and the
  Rev.D brightness, landscape, call sign and USB console work (PR #160), all
  under review.
- **eriksalo**: the experimental port to the Zeenko LiteVNA 64, and its
  maintainer (PR #150, issue #25).
- **chrismyers2000**: a USB serial port and console for the NanoVNA-F V2,
  tested on a Rev.C unit (PR #211, under review).
- **robiaman**: knob and battery reports on a DeepVNA 101 with hardware 3.2,
  and his own improvements for that board (issue #52, PR #241).
- **Sidpatchy**: an experimental build of full DipStick for the 2.8" NanoVNA-H
  (PR #101). **Waffleslop**: an installer script for the H4 (PR #90).
  **thombowles**: a Signal Generator screen for the H4 (PR #114).
  **uzzambutt**: extended charts and themes for Lite (PR #112). All under
  review.

**Testing and reports**

- **NickLD**: found and measured the LoRa/33cm calibration fault on a 2.8" H,
  and confirmed the fix (issue #72).
- **Damien0505**: found and traced the OPEN-step warning on units with a small
  raw signal (issue #45).
- **cbyrdmo**: ran DT-1.14 and DT-1.15 on a real H4 (issue #73).
- **anribeson**: asked for the NanoVNA-F V3 port and was the first to run it on
  a real V3 (issues #50, #53). **DirtyOptics**: the first V0.2 report, on a
  Rev.D unit (issue #53).
- **sorensandvold-spec**, **SergiuEpure** and **M0MBN**: NanoVNA-F V2 screen and
  update reports, and tests on units with other screens and Rev.C boards
  (issues #30, #33, #49).
- **pelakuti**, **timborn** and **Steven80808**: working reports from other
  units (issues #85, #82, #46).
- **K7BUX**: NanoVNA-Saver failing on the H4 (issue #29).
- **dtpoirot-git**: the touch calibration tap fault (issue #19) and macOS
  install reports (issues #16 to #18, #57).
- **Diaz-762**: the battery percentage on Lite (issue #15).
- **Mesh Dealer Dave** (MeshedUpMeshHead): reporting the 128 KB flashing
  problem with a clear log (issue #7).
- **k2ece** and **ensjens**: reporting the upside-down touchscreen (issue #5).
- **Kalib-KN4V**: reporting the upside-down screen on ST7789 NanoVNA-Hs (issue #9).
- **coreymckay4433** (YouTube): the idea for Coax Test (impedance and velocity
  factor of a cable).
- **superLost2**: a DipStick Lite right-edge text-clipping regression check (PR #87).
- **TrashHauler**: round after round of DT-1.17 test builds on an H4 4.4_ZK,
  starting from a stock backup each time, and the band list that named the
  wrong slot (issue #176). In DT-2.0: the test builds from test 6 on, with
  the SD card checks on exFAT and FAT32, Choke Check compared with the stock
  firmware on a real choke, and the reports behind "no calibration, no
  verdict" and the Tune Mode calibration fix (issue #147).
- **smolz**, **genmce**, **2metertuesday-Albert** and **kb8fjo**: ran the
  DT-2.0 test builds on their own H4s. The read-backs from genmce and smolz
  showed both parts written and the factory calibration untouched
  (issue #147).
- **Slushy90**: found that Antenna Check could say ON TARGET at a very high
  SWR and fixed it on Lite (issue #324, PR #326). The same fix is in DT-2.0
  and in the F V2 test builds.
- **alekm**: a full run of the DT-1.17 test 4 checklist on hardware 4.2, and
  the finding that calibrations from older stock firmware are not imported
  (issue #176).
- **Flying-Pit**, **N7SIX**, **Mikahertz**, **fredzo** and **SP6VWN**: the
  battery reading and the knob on the original NanoVNA-F and DeepVNA 101,
  with probe runs, videos and measurements on hardware 3.1 and 3.2
  (issue #52).
- **G4KCM**: ran the two NanoVNA-F V2 Rev.D test files that narrowed down a
  start-up fault (issue #189).
- **AlainTH**: Lite reports on a 2.8" H, including the Smith chart freeze
  (issues #118, #180). **eto07eto-rgb**: the Lite freeze reports (issue #186).
- **BUSHA** and **apirkle**: ran the LiteVNA 64 port on a second and a third
  unit, and apirkle found a way back to the stock firmware that worked
  (PR #150).
- **WhiteElf**: hardware notes on the NanoVNA-F V2 Rev.C3 (issue #214).

Want to help? See [CONTRIBUTING.md](https://github.com/HamRadioDude/NanoVNA-DipStick/blob/main/CONTRIBUTING.md).

### Supporters

DipStick is free. Thanks to everyone who supports the channel on
[Buy Me a Coffee](https://buymeacoffee.com/hamradiodude): you keep projects
like this going.

### Licenses and sources

DipStick is free software under the GNU General Public License, version 3 or
later ([LICENSE](../LICENSE)), like NanoVNA-D. Every firmware file on the
[releases page](https://github.com/HamRadioDude/NanoVNA-DipStick/releases)
is built from the tagged commit of its release, so the exact source of any
file is always here.

What DipStick builds on, and under which licence:

| Part | Licence | Where |
|---|---|---|
| NanoVNA-D by DiSlord, from the original NanoVNA by edy555 | GPL v3 or later | the original project (copyright headers kept in each file) |
| ChibiOS (H4 and Lite) | GPL v3 (RT) and Apache 2.0 (HAL) | `ChibiOS/` in the original project |
| FatFs (SD card) | FatFs licence (BSD style) | `FatFs/` |
| The original NanoVNA-F's radio code, from the maker's public source | GPL v3 or later | `NANOVNA_F/` in the original project |
| NanoVNA V2 port (ukbodypilot) | see [NANOVNA_V2/README.md](https://github.com/HamRadioDude/NanoVNA-DipStick/blob/main/NANOVNA_V2/README.md#licences-and-credits) | `NANOVNA_V2/` in the original project |
| AetherVNA by the AetherSDR project: the hardware layer of the LiteVNA 64 test build | GPL v3 or later | `LITEVNA64/aether/` |
| Text: Atkinson Hyperlegible by the Braille Institute, Ohm sign from DejaVu Sans | SIL Open Font License 1.1 | `vna_modules/FONTS-LICENSE.md` |

**The Windows kits** also contain two programs that are not part of DipStick,
included unchanged from the official dfu-util 0.11 Windows binaries:
**dfu-util** (GPL v2 or later) and **libusb** 1.0.24 (LGPL v2.1 or later). Each
kit carries both licences. Their source code, in the exact versions included,
is on the [third-party sources](https://github.com/HamRadioDude/NanoVNA-DipStick/releases/tag/third-party-sources)
release.

**The NanoVNA V2 port** builds on mculib, which has no licence yet. Until
that is settled or mculib is replaced, no NanoVNA V2 firmware is released
from this repository. The replacement is under way: see
[the NanoVNA V2_2 section](https://github.com/HamRadioDude/NanoVNA-DipStick#other-hardware-nanovna-v2_2-saa-2n).

- Original NanoVNA-D README: [doc/README-NanoVNA-D.md](https://github.com/HamRadioDude/NanoVNA-DipStick/blob/main/doc/README-NanoVNA-D.md).

Not affiliated with RigExpert or any analyzer maker. Use at your own risk;
the NanoVNA puts out a very low-power signal and is not for transmitter power.

**Dude Tested** · 73
