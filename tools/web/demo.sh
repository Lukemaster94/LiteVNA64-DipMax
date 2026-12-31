#!/bin/sh
# Builds docs/demo.wasm from the firmware's screens. Needs: pip install ziglang
set -e
cd "$(dirname "$0")/../.."
python3 -m ziglang cc -target wasm32-wasi -mexec-model=reactor -Os -s -w -o docs/demo.wasm \
  -DDT_GFX_INSPECT -DDT_V2 -DDT_LITEVNA -DDT_FREQ64 -DDT_HOST_PORT_ARROW -DDT_CUSTOM_RANGE -DDT_S21 -DDT_CHOKE_JIG \
  -DDT_RES_MARK -DDT_TUNE_UNCAL -DDT_ADVICE_GATE -DDT_PORT_EXT -DDT_BUILD="\"$(sed -n s/^VERSION=//p LITEVNA64/compile.sh)\"" -I. -Ivna_modules -ILITEVNA64 \
  tools/web/demo.c vna_modules/dt_screens.c vna_modules/dt_gfx.c vna_modules/dt_fonts.c tools/sim/ext_stub.c
ls -l docs/demo.wasm
