// DipMax's firmware on a PC, for tools/web/live.js: the console is on stdin and stdout, as the unit has it on USB.
// Real: console.c, dipstick.c, board.c, the panel driver with its picture output, and all screens. Made up here: the
// clock, the USB port, what is measured, and memory where the chip has its registers. It says nothing about USB itself.
#define _GNU_SOURCE
#include <poll.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <time.h>
#include <unistd.h>
#include "aether/hw.h"
#include "aether/vna.h"

static uint32_t spi_reads;                                 // the panel is always ready, and an answer follows every byte sent
#undef SPI_STS
#define SPI_STS (2u | (spi_reads++ & 1u))
#include "aether/lcd.c"

// ---- the console, one line at a time as in usb.c ----
static char line[160], out[1 << 16]; static int len, ready, n_out;
static int part, pace = 20;                                // `part n`, only here: 0 antenna, 1 OPEN, 2 SHORT, 3 LOAD. `pace n`: ms a point
static void flush(void) { for (int at = 0; at < n_out;) { ssize_t n = write(1, out + at, n_out - at); if (n <= 0) exit(0); at += n; } n_out = 0; }
void con_putc(char c) { out[n_out++] = c; if (n_out == sizeof out) flush(); }
void con_puts(const char *s) { while (*s) con_putc(*s++); }
void con_hex(uint32_t v, int digits) { char b[9]; snprintf(b, sizeof b, "%0*x", digits, v); con_puts(b); }
void con_udec(uint32_t v) { char b[12]; snprintf(b, sizeof b, "%u", v); con_puts(b); }
void con_flush(void) { flush(); }
int usb_enumerating(void) { return 0; }
const char *usb_line(void) { return ready ? line : 0; }
void usb_take_line(void) {
  if (!ready) return;
  if (!strncmp(line, "part ", 5)) part = atoi(line + 5); else if (!strncmp(line, "pace ", 5)) pace = atoi(line + 5); else console_line(line);
  con_puts("ch> "); len = 0; ready = 0;
}
static void usb_read(void) {
  struct pollfd p = {0, POLLIN, 0};
  while (!ready && poll(&p, 1, 0) > 0) {
    char c;
    if (read(0, &c, 1) != 1) exit(0);
    if (c == '\r') { if (len) { line[len] = 0; ready = 1; } } else if (len < (int)sizeof line - 1) line[len++] = c;
  }
}

// ---- clock and processor ----
volatile uint32_t ms_ticks; uint32_t core_hz = 96000000;
void service(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); ms_ticks = t.tv_sec * 1000 + t.tv_nsec / 1000000; if (n_out) flush(); usb_read(); }
void wdt_feed(void) {}
int clock_on_tcxo(void) { return 1; }
int clock_use_tcxo(void) { return 1; }
int jog_left(void) { return 0; }
int jog_pressed(void) { return 0; }
void enter_bootloader(void) { flush(); exit(0); }

// ---- measuring: 20 ms a point, about as long as on the unit ----
sweep_cfg_t sweep_cfg = {.points = 101, .split = BAND_SPLIT}; point_t pts[POINTS_MAX]; uint16_t adc_buf[BUF_PX]; uint8_t capture_s11_only;
void vna_adc_init(void) {}
int ms_read(uint8_t reg, uint8_t *v, int n) { (void)reg; memset(v, 0, n); return 1; }
int measure_point(int i, uint64_t f) {
  double x = ((double)f / 14.2e6 - 1) * 24, d = 4 + x * x;      // a series resonance at 14.2 MHz, 50 ohm there
  pts[i] = (point_t){.s11 = {(float)(part == 0 ? x * x / d : part == 1 ? 1 : part == 2 ? -1 : 0), (float)(part ? 0 : -2 * x / d)}};
  uint32_t t0 = ms_ticks;
  while ((int)(ms_ticks - t0) < pace) { usleep(1000); service(); }
  return 0;
}

static void *map(uint32_t at, uint32_t size) {
  void *p = mmap((void *)(uintptr_t)at, size, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS | MAP_FIXED_NOREPLACE, -1, 0);
  if (p != (void *)(uintptr_t)at) { perror("mmap"); exit(2); }
  return p;
}
// Erasing and programming are only register writes here, so saved data goes into the flash area by hand
int __wrap_lv_flash_erase(uint32_t at, uint32_t n) { memset((void *)(uintptr_t)at, 0xFF, n); return 1; }
int __wrap_lv_flash_write(uint32_t at, const void *d, uint32_t n) { memcpy((void *)(uintptr_t)at, d, n); return 1; }

void ui_background(void);
int main(void) {
  memset(map(0x08050000, 0x30000), 0xFF, 0x30000);
  map(0x40000000, 0x30000);
  for (int p = 0; p < 4; p++) GPIO_IDT(p) = 0xFFFF;            // nothing pressed, no card
  for (;;) { service(); usb_take_line(); ui_background(); }
}
