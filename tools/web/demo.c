// DipMax in the browser, for the page's "Try it" section: the real screens and the PC simulator's stand-ins
// (tools/sim/dt_sim.c), built as WebAssembly by demo.sh. docs/demo.js draws the screen and sends taps and jog.
#include <stdint.h>
uint32_t dt_ext_get(void);
void dt_ext_set(uint32_t ps);
static void dfu_asked(void);
#define __DFU_SOFTWARE_MODE__
#define ui_enter_dfu dfu_asked                             // Settings > Firmware update, pressed twice
#include "../sim/dt_sim.c"
#define API(name) __attribute__((export_name(name)))

// What hangs on the ports. AUTO: what the screen in front asks for.
enum { AUTO, ANTENNA, NOTHING, CABLE, COIL, FILTER, CHOKE, THRU, KIT_OPEN, KIT_SHORT, KIT_LOAD, LEADS, LEADS_APART, CABLE_SHORTED };
static const uint8_t part_of[] = {0, PART_ANTENNA, PART_NOTHING, PART_CABLE, PART_COIL, PART_BPF, PART_CHOKE_JIG, PART_THRU,
                                  PART_OPEN, PART_SHORT, PART_LOAD, PART_JIG, PART_JIG_APART, PART_CABLE};
static int chosen = AUTO, now_on = ANTENNA;

static int wanted(void) {
  switch (U.view) {
  case V_CAL_STEP: { static const uint8_t kit[] = {KIT_OPEN, KIT_SHORT, KIT_LOAD, THRU}; return kit[U.cal_step & 3]; }
  case V_CABLE: case V_CABLE_TBL: return CABLE;
  case V_COAXT:  return U.cx_step == 2 ? CABLE_SHORTED : CABLE;
  case V_PART:   return COIL;
  case V_FILTER: return FILTER;
  case V_CHOKE:  return U.ck_step == 1 ? LEADS : U.ck_step == 2 ? LEADS_APART : CHOKE;
  case V_CHART:  return U.chart == DT_CHART_LOSS ? FILTER : U.chart == DT_CHART_FAULT ? CABLE : ANTENNA;
  case V_HELP: case V_KEYPAD: case V_NAME: case V_NAMEKB: return now_on;
  default: return ANTENNA;
  }
}
// An antenna for nearly everything, good on some bands and poor on others: resonance, ohms there, Q
// (all of them act on each other, so these are the values that give 31 ohm at 1.862 MHz, 36 at 3.64, 57 at 7.085 and so on)
static const struct { double mhz, r, q; } dips[] = {
  {1.859, 30.9, 26}, {3.632, 35.9, 17}, {7.03, 55.9, 13}, {10.115, 65.4, 13}, {14.04, 46.9, 12}, {18.01, 79.4, 12}, {21.27, 63.6, 12}, {24.977, 116, 11},
  {28.935, 44.4, 11}, {51.12, 66.5, 10}, {145.55, 41.1, 9}, {434.5, 62.5, 9}, {862.2, 56.9, 9}, {1288.3, 79.1, 9}, {2440.8, 45.4, 8}, {5820.7, 36.9, 8}};
// It moves a little in the wind: the dips wander by less than a tenth of a percent, the ohms by two percent
static void sway(void) {
  double t = sim_now / 1000.0;
  n_res = (int)(sizeof dips / sizeof dips[0]);
  for (int i = 0; i < n_res; i++) {
    res[i].fr = dips[i].mhz * 1e6 * (1 + 6e-4 * sin(t / 4.1 + i) + 3e-4 * sin(t / 1.3 + 2 * i));
    res[i].rr = dips[i].r * (1 + 0.018 * sin(t / 5.7 + 3 * i));
    res[i].q = dips[i].q;
  }
}
static void before_sweep(void) { now_on = chosen ? chosen : wanted(); attached = part_of[now_on]; cab_end = now_on == CABLE_SHORTED ? -1 : 1; sway();
  if (dt_band >= 0) { bpf_fc = dt_band_center(dt_band); bpf_bw = 0.09 * bpf_fc; }   // the filter is one for the band in use
}

static uint32_t seed = 1;
static float noise(void) {                                 // near enough to a bell curve, 1 sigma
  float s = 0;
  for (int i = 0; i < 4; i++) { seed = seed * 1664525u + 1013904223u; s += (int)(seed >> 16) - 32768; }
  return s / 32768.0f * 0.87f;
}
static float kept[2][SWEEP_POINTS_MAX][2]; static uint8_t kept_n;   // the running average, and how many sweeps are in it
static struct { freq_t a, b; int n, part; uint32_t ext; } kept_of;
// What the ideal reading of the simulator lacks: noise that grows with the frequency, what is left after a calibration,
// the port extension and Settings > Averaging
static void after_sweep(void) {
  bool cal = (cal_status & CALSTAT_APPLY) != 0;
  uint32_t ext = cal && !dt_ext_hold ? dt_ext_get() : 0;
  for (int i = 0; i < sweep_points; i++) {
    double f = getFrequency(i), up = f / 1e9;
    float n1 = 0.0005f + 0.0007f * up, n2 = 0.00004f + 0.00012f * up;
    double complex g = measured[0][i][0] + I * measured[0][i][1], t = measured[1][i][0] + I * measured[1][i][1];
    if (cal) g += (0.0025 + 0.004 * up) * cexp(-I * (2 * M_PI * f * 2.3e-9 + 0.7));
    g += n1 * noise() + I * n1 * noise();
    t = t * (1 + 0.0009 * noise() + I * 0.0009 * noise()) + n2 * noise() + I * n2 * noise();
    if (ext) g *= cexp(I * 2 * M_PI * f * 2 * ext * 1e-12);
    measured[0][i][0] = creal(g); measured[0][i][1] = cimag(g);
    measured[1][i][0] = creal(t); measured[1][i][1] = cimag(t);
  }
  // As sweep_inner() in LITEVNA64/dipstick.c: it starts over when something else is swept or connected
  unsigned n = dt_avg_block || !cal ? 1 : DT_AVG_N;
  if (n < 2 || kept_of.a != frequency0 || kept_of.b != frequency1 || kept_of.n != sweep_points || kept_of.part != now_on || kept_of.ext != ext) kept_n = 0;
  kept_of.a = frequency0; kept_of.b = frequency1; kept_of.n = sweep_points; kept_of.part = now_on; kept_of.ext = ext;
  if (kept_n < n) kept_n++;
  for (int c = 0; c < 2; c++) for (int i = 0; i < sweep_points; i++) for (int k = 0; k < 2; k++)
    measured[c][i][k] = kept[c][i][k] = kept_n < 2 ? measured[c][i][k] : kept[c][i][k] + (measured[c][i][k] - kept[c][i][k]) / kept_n;
}

// Two screens the unit draws outside DipMax's own: the touch calibration and the restart into the bootloader
enum { RUNS, CROSSES, LEAVING, DARK };
static int mode, crosses, touch_cals; static uint32_t left_at;
static void dfu_asked(void) { mode = LEAVING; left_at = sim_now; }
static const int16_t cross_at[3][2] = {{40, 60}, {280, 60}, {40, 420}};
static void plain_screen(void) {
  dt_gfx_set_memory(dt_gfx_mem, sizeof dt_gfx_mem);
  dt_gfx_begin(0);
  if (mode == CROSSES) {
    for (int i = 0; i <= crosses && i < 3; i++) {
      uint16_t c = i < crosses ? 0x2ECB : 0xFE40;
      dt_rect(cross_at[i][0] - 16, cross_at[i][1] - 1, 33, 3, c); dt_rect(cross_at[i][0] - 1, cross_at[i][1] - 16, 3, 33, c);
    }
    dt_text(160, 190, &dt_font_bodyb, 0xFE40, DT_CENTER, "Touch calibration");
    dt_text(160, 226, &dt_font_small, 0xFFFF, DT_CENTER, "Touch the center of each yellow cross");
    dt_text(160, 246, &dt_font_small, 0xFFFF, DT_CENTER, "with a fingernail or a stylus.");
    dt_text(160, 276, &dt_font_small, 0xAD55, DT_CENTER, "Jog left or right: leave it as it was");
  } else if (mode == LEAVING) {
    dt_text(160, 190, &dt_font_bodyb, 0xFE40, DT_CENTER, "Firmware update");
    dt_text(160, 226, &dt_font_small, 0xFFFF, DT_CENTER, "Let go of the jog. The unit restarts in");
    dt_text(160, 246, &dt_font_small, 0xFFFF, DT_CENTER, "its bootloader, ready for a firmware file.");
    dt_text(160, 276, &dt_font_small, 0xAD55, DT_CENTER, "Switch off and on to cancel.");
  }
  dt_gfx_render(0, DT_H, spi_buffer, SPI_BUFFER_SIZE, dt_flush);
}
static void act_now(uint16_t op) {
  if (mode >= LEAVING) return;
  if (mode == CROSSES) {                                   // a touch takes the next cross, the jog gives up
    q_btn = 0; q_touch_phase = 0;
    if (op == OP_LEVER || ++crosses == 3) { mode = RUNS; U.dirty = true; dt_ui_draw(0); } else plain_screen();
    return;
  }
  operation_requested = op; dt_ui_input(); operation_requested = 0;
  dt_ui_draw(0);
  if (touch_cal_runs != touch_cals) { touch_cals = touch_cal_runs; mode = CROSSES; crosses = 0; }
  if (mode) plain_screen();
}

API("boot") void demo_boot(void) {
  sim_before_sweep = before_sweep; sim_after_sweep = after_sweep;
  cab_vf = 0.66; cab_k = 0.16;                             // 10 m of RG-58
  config._brightness = 100; DT_CFG_FLAGS |= DT_FLAG_ROT_ALT;   // the LiteVNA's own way up: Screen says Normal
  dt_ui_start();
  for (int r = 0; r < DT_CAL_PRESETS; r++) {               // calibrated on every range, with the THRU step
    dt_go(V_CAL_SETUP, r); dt_select();
    for (int i = 0; i < 4 && U.view == V_CAL_STEP; i++) dt_cal_measure();
  }
  dt_select_band(3); dt_band = 3;
  dt_go(V_MENU, 0);
  dt_splash_show();
}
API("start") void demo_start(void) { U.dirty = true; dt_ui_draw(REDRAW_ALL); }
// A sweep takes 5 ms a point here, a quarter of the unit's time. Held, there is none and the screen stays.
API("tick") void demo_tick(uint32_t ms) {
  static struct { freq_t a, b; int n; } of; static uint32_t since;
  static uint32_t last;                                    // the clock goes on from where it is: the program moves it too while it waits
  if (last && ms - last < 5000) sim_now += ms - last;
  last = ms;
  if (mode == LEAVING && sim_now - left_at > 2000) { mode = DARK; plain_screen(); }
  if (mode) return;
  if (of.a != frequency0 || of.b != frequency1 || of.n != sweep_points || dt_hold) { of.a = frequency0; of.b = frequency1; of.n = sweep_points; since = sim_now; }
  bool done = !dt_hold && sim_now - since >= (uint32_t)sweep_points * 5;
  if (done) { sim_sweep(); dt_sweep_fresh = true; since = sim_now; }
  dt_ui_draw(done ? REDRAW_PLOT : 0);
}
API("tap") void demo_tap(int x, int y) {
  if (DT_CFG_FLAGS & DT_FLAG_ROT_ALT) { q_touch_y = x; q_touch_x = LCD_WIDTH - 1 - y; }
  else { q_touch_x = y; q_touch_y = LCD_HEIGHT - 1 - x; }
  q_touch_phase = 1;
  act_now(OP_TOUCH);
}
API("jog") void demo_jog(int d) { q_btn = (d > 0) != !!(DT_CFG_FLAGS & DT_FLAG_ROT_ALT) ? EVT_UP : EVT_DOWN; act_now(OP_LEVER); }
API("push") void demo_push(int held) { q_btn = EVT_BUTTON_SINGLE_CLICK; q_release = held ? EVT_BUTTON_DOWN_LONG : EVT_BUTTON_SINGLE_CLICK; act_now(OP_LEVER); }
API("connect") int demo_connect(int what) { if (what >= 0) chosen = what; return now_on = chosen ? chosen : wanted(); }
// The page's shortcuts: a menu row, opened as if it was tapped
API("open") void demo_open(int n) {
  static const struct { uint8_t view, row; } go[] = {{V_MENU, M_CHECK}, {V_MENU, M_MULTI}, {V_ADV, A_SMITH}, {V_MENU, M_CABLE},
                                                     {V_ADV, A_FILTER}, {V_ADV, A_CHOKE}, {V_MENU, M_CAL}, {V_MENU, M_SETTINGS}};
  if (n < 0 || n >= (int)(sizeof go / sizeof go[0])) return;
  if (mode >= LEAVING) return;
  mode = RUNS;
  dt_go(go[n].view, go[n].row); dt_select(); demo_start();
}
API("screen") const void *demo_screen(void) { return fb; }
API("turned") int demo_turned(void) { return !(DT_CFG_FLAGS & DT_FLAG_ROT_ALT); }
API("view") int demo_view(void) { return U.view; }
API("bright") int demo_bright(void) { return config._brightness; }
API("dark") int demo_dark(void) { return mode == DARK; }
