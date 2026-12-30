// The picture at power-on (LiteVNA 64): the DipStick sign on a wall, STICK sprayed out and MAX sprayed under it.
// Packed by tools/dtsplash.py, unpacked here a few rows at a time. Included by dt_ui.c.
//
// GPL v3 or later, same as NanoVNA-D.
#include "dt_splash_data.h"
#define DT_SPLASH_H    408             // rows of the picture; the lines under it are ordinary text, so a new version needs no new picture
#define DT_SPLASH_ROWS 4               // rows sent at a time

// All its memory is the drawing band: the pixels to send, three rows of colour numbers, the probabilities
typedef struct {
  uint16_t px[DT_SPLASH_ROWS * DT_W];
  uint8_t  row[3][DT_W + 3];           // two columns of margin on the left, one on the right
  uint16_t p[3072];
  uint32_t range, code;
  const uint8_t *in;
} dt_splash_t;
_Static_assert(sizeof(dt_splash_t) <= sizeof spi_buffer, "the unpacker fits in the drawing band");

static int dt_splash_bit(dt_splash_t *s, int i) {
  uint32_t bound = (s->range >> 11) * s->p[i];
  int b = s->code >= bound;
  if (!b) { s->range = bound; s->p[i] += (2048 - s->p[i]) >> 5; }
  else { s->code -= bound; s->range -= bound; s->p[i] -= s->p[i] >> 5; }
  while (s->range < 1u << 24) {
    s->range <<= 8;
    s->code = s->code << 8 | (s->in < dt_splash_data + sizeof dt_splash_data ? *s->in++ : 0);
  }
  return b;
}

// NIGHT keeps the eyes used to the dark: the same picture in reds only
static uint16_t dt_splash_color(int v, bool night) {
  uint16_t c = v < (int)(sizeof dt_splash_pal / sizeof dt_splash_pal[0]) ? dt_splash_pal[v] : 0;
  if (!night) return c;
  int l = ((c >> 11) * 2 * 5 + (c >> 5 & 63) * 9 + (c & 31) * 2 * 2) >> 4;   // brightness, 0 to 63
  return (uint16_t)((l * 7 / 16) << 11 | (l / 4) << 5 | l / 10);
}

static void dt_splash_show(void) {
  dt_splash_t *s = (dt_splash_t *)(void *)spi_buffer;
  bool night = DT_THEME_IDX == 1;
  dt_apply_rotation();
  memset(s->row, 0, sizeof s->row);
  for (int i = 0; i < 3072; i++) s->p[i] = 1024;
  s->range = 0xFFFFFFFFu; s->code = 0; s->in = dt_splash_data + 1;     // the first byte is always 0
  for (int i = 0; i < 4; i++) s->code = s->code << 8 | *s->in++;
  for (int y = 0; y < DT_SPLASH_H; y++) {
    uint8_t *r = s->row[y % 3] + 2, *n = s->row[(y + 2) % 3] + 2, *nn = s->row[(y + 1) % 3] + 2;
    for (int x = 0; x < DT_W; x++) {
      int w = r[x - 1], u = n[x], v;
      int c = (w == n[x - 1]) | (n[x - 1] == u) << 1 | (u == n[x + 1]) << 2 | (w == r[x - 2]) << 3 | (u == nn[x]) << 4;
      if (!dt_splash_bit(s, w << 5 | c)) v = w;
      else if (u != w && !dt_splash_bit(s, 1024 + (u << 5 | c))) v = u;
      else {
        int t = 1;
        for (int k = 0; k < 5; k++) t = t << 1 | dt_splash_bit(s, 2048 + (w << 5 | t));
        v = t & 31;
      }
      r[x] = (uint8_t)v;
      s->px[y % DT_SPLASH_ROWS * DT_W + x] = dt_splash_color(v, night);
    }
    if (y % DT_SPLASH_ROWS == DT_SPLASH_ROWS - 1) lcd_bulk(0, y - (DT_SPLASH_ROWS - 1), DT_W, DT_SPLASH_ROWS);   // px is at the start of spi_buffer
  }
  // The pavement: what this is, and whose work it stands on
  const dt_theme_t *t = &dt_themes[DT_THEME_IDX];
  dt_gfx_set_memory(dt_gfx_mem, sizeof dt_gfx_mem);
  dt_gfx_begin(t->bg);
  dt_hline(0, DT_SPLASH_H, DT_W, 2, t->border);
  dt_text(DT_W / 2, DT_SPLASH_H + 10, &dt_font_bodyb, t->strong, DT_CENTER, "LiteVNA 64 \x80 " DT_LITEVNA_VERSION);
  dt_text(DT_W / 2, DT_SPLASH_H + 31, &dt_font_small, t->text, DT_CENTER, "Unofficial. From DipStick by Dude Tested and Friends");
  dt_gfx_render(DT_SPLASH_H, DT_H, spi_buffer, SPI_BUFFER_SIZE, dt_flush);
  dt_gfx_invalidate();                 // the menu after it is sent whole
}
