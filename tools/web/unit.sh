#!/bin/sh
# Builds DipMax's firmware for this PC (Linux): sh unit.sh <file>. Used by tools/web/test.py
set -e
out=$(realpath -m "$1")
cd "$(dirname "$0")/../../LITEVNA64"
FEATURES=$(sed -n 's/^FEATURES="\(.*\)"/\1/p' compile.sh)
gcc -O1 -g -w -fno-strict-aliasing -fsanitize=address,undefined -fno-sanitize=shift,alignment -o "$out" \
  -DDT_V2 -DDT_LITEVNA -DDT_FREQ64 -DDT_HOST_PORT_ARROW -DDT_PORT_EXT $FEATURES -DDT_BUILD="\"$(sed -n s/^VERSION=//p compile.sh)\"" \
  -DDT_BUILD_DAY='"pc"' -DDT_BUILD_HM='"pc"' -I. -I.. -I../vna_modules -Wl,--wrap=lv_flash_erase,--wrap=lv_flash_write \
  ../tools/web/unit.c console.c dipstick.c board.c sd.c bmp.c shot.c aether/gpio.c aether/font5x7.c ../FatFs/ff.c ../FatFs/ffunicode.c \
  ../vna_modules/dt_screens.c ../vna_modules/dt_gfx.c ../vna_modules/dt_fonts.c -lm
