"""Checks the web page without a unit: the installer must send the same bytes as lv_flash.py and refuse the wrong unit or file.
On Linux with gcc the live control is also tried on the real firmware code, built for the PC. Needs Node.js and pyserial."""
import importlib.util
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("lv_flash", ROOT / "LITEVNA64/lv_flash.py")
lv_flash = importlib.util.module_from_spec(spec)
spec.loader.exec_module(lv_flash)


class Port:
    """Answers like the bootloader and keeps what was written."""
    log = reply = b""

    def write(self, data):
        self.log += data
        if data[:1] == b"\x10":
            self.reply += bytes([2, 1, 0, 255, 0])
        if data[:1] == b"\x28":
            self.reply += b"\x32"

    def read(self, n):
        out, self.reply = self.reply[:n], self.reply[n:]
        return out

    def reset_input_buffer(self):
        self.reply = b""


port = Port()
image = max((ROOT / "docs/firmware").glob("*.bin"))
lv_flash.flash(port, image.read_bytes(), False)
with tempfile.TemporaryDirectory() as folder:
    sent = Path(folder) / "sent.bin"
    sent.write_bytes(port.log)
    if subprocess.run(["node", ROOT / "tools/web/test.js", sent]).returncode:
        sys.exit(1)
    if not (sys.platform == "linux" and shutil.which("gcc")):
        sys.exit("The rest needs Linux and gcc: the live control was not tried on the firmware code.")
    unit = Path(folder) / "unit"
    subprocess.run(["sh", ROOT / "tools/web/unit.sh", unit], check=True)
    sys.exit(subprocess.run(["node", ROOT / "tools/web/live.js", unit]).returncode)
