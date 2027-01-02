// The DipMax versions the page can install, newest first. The first one is chosen at the start. Part of DipMax, GPL-3.0-or-later.
// Each file is firmware/LiteVNA64_DipMax-<name>.bin, exactly as built (and tested, if tested). tools/web/test.js checks size and SHA-256.
// state: "test" (not tested on a unit) or "ok" (tested or at least tried on a unit, the note says how far). source: the commit or tag it was built from.
(function (root) {
  "use strict";
  const VERSIONS = [
    { name: "max58", date: "2 Jan 2027", state: "ok", note: "Newest, installed and operated on a unit", size: 233952, source: "1758c7d",
      sha: "8360d0bcbcb5e5e0e2a92db0d3c8c34956766ac0e21c14afbe06a7296fefd2b2", text: "Safer backups on the SD card: a unit without a calibration no longer replaces a good backup." },
    { name: "max57", date: "2 Jan 2027", state: "ok", note: "Installed and operated on a unit", size: 233616, source: "0c1fcc3",
      sha: "96186339eb7c206a60883ec5e420117e4909a5828ec5db33dfe694ad09561eed", text: "New menus that say what each tool is for, and bands from 2200 m to 5.8 GHz under the names people use. Scan Bands asks what to scan." },
    { name: "max53", date: "31 Dec 2026", state: "ok", note: "Installed and operated on a unit", size: 229172, source: "8a2aa40",
      sha: "06a4839f9b99e91988e72cfc1a552e54c57c6890b41f6af83a77b44d00de322d", text: "Live control: operate the unit from this page." },
    { name: "max52", date: "31 Dec 2026", state: "ok", note: "Tried briefly on a unit", size: 227232, source: "f954744",
      sha: "de022f1399f93cffa030faf93188b1202b0ce94fd3ea9a9f3ea736b90a84b6d1", text: "Settings > Device > Firmware update really starts the bootloader. In older versions it does nothing." },
    { name: "max51", date: "31 Dec 2026", state: "ok", note: "Tried briefly on a unit", size: 227024, source: "1826bd7",
      sha: "1f4827eb0a5c0b88b0ae91dee2a08e90c47c4c58c034f227522cb25f9c665b37", text: "Change for opening the USB port on Windows 11, by haplm." },
    { name: "max50", date: "30 Dec 2026", state: "ok", note: "Tested on a unit", size: 226632, source: "dipmax-max50",
      sha: "cebd2941838d82f96ea0d67d02da91b27ce54d8f55fe9df470ccc7a564efb709", text: "The picture at power-on stays longer." },
    { name: "max49", date: "30 Dec 2026", state: "ok", note: "Tried on a unit for a few hours", size: 226632, source: "17d3cec",
      sha: "2f6242aac641c86174161b3d68b38413258f87b421c6d6cfb1c33024a37bb323", text: "A picture at power-on, and About names everyone who helped." },
    { name: "max48", date: "30 Dec 2026", state: "ok", note: "Tested on a unit, with the most measurements", size: 215952, source: "max48",
      sha: "62977ac948422b4b508023ceb183f5b0cf0cb435155b6a3e35c6d7f68eff0f4f", text: "First public version. A reading that is too strong is measured again with less gain." },
  ];
  for (const v of VERSIONS) v.file = `firmware/LiteVNA64_DipMax-${v.name}.bin`;
  if (typeof module !== "undefined") module.exports = VERSIONS; else root.LvVersions = VERSIONS;
})(typeof self !== "undefined" ? self : this);
