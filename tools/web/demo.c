// DipMax in the browser, for the page's "Try it" section: the real screens and the PC simulator's stand-ins
// (tools/sim/dt_sim.c), built as WebAssembly by demo.sh. docs/demo.js draws the screen and sends taps and jog.
#include <stdint.h>
uint32_t dt_ext_get(void);
void dt_ext_set(uint32_t ps);
#include "../sim/dt_sim.c"
#define API(name) __attribute__((export_name(name)))

// What hangs on the ports. AUTO: what the screen in front asks for.
enum { AUTO, ANTENNA, NOTHING, CABLE, COIL, FILTER, CHOKE, THRU, KIT_OPEN, KIT_SHORT, KIT_LOAD, LEADS, LEADS_APART };
static const uint8_t part_of[] = {0, PART_ANTENNA, PART_NOTHING, PART_CABLE, PART_COIL, PART_BPF, PART_CHOKE_JIG, PART_THRU,
                                  PART_OPEN, PART_SHORT, PART_LOAD, PART_JIG, PART_JIG_APART};
static int chosen = AUTO, now_on = ANTENNA;

static int wanted(void) {
  switch (U.view) {
  case V_CAL_STEP: { static const uint8_t kit[] = {KIT_OPEN, KIT_SHORT, KIT_LOAD, THRU}; return kit[U.cal_step & 3]; }
  case V_CABLE: case V_CABLE_TBL: case V_COAXT: return CABLE;
  case V_PART:   return COIL;
  case V_FILTER: return FILTER;
  case V_CHOKE:  return U.ck_step == 1 ? LEADS : U.ck_step == 2 ? LEADS_APART : CHOKE;
  case V_CHART:  return U.chart == DT_CHART_LOSS ? FILTER : U.chart == DT_CHART_FAULT ? CABLE : ANTENNA;
  case V_HELP: case V_KEYPAD: case V_NAME: case V_NAMEKB: return now_on;
  default: return ANTENNA;
  }
}
static void connect(void) { now_on = chosen ? chosen : wanted(); attached = part_of[now_on]; }

static uint32_t seed = 1;
static float noise(void) { seed = seed * 1664525u + 1013904223u; return ((int)(seed >> 16) - 32768) / 32768.0f; }
static void sweep_once(void) {
  if (dt_hold) return;
  sim_sweep();
  for (int c = 0; c < 2; c++) for (int i = 0; i < sweep_points; i++) for (int k = 0; k < 2; k++)
    measured[c][i][k] += noise() * (c ? 0.0001f : 0.0012f);
  dt_sweep_fresh = true;
}
static void act_now(uint16_t op) { operation_requested = op; dt_ui_input(); operation_requested = 0; dt_ui_draw(0); }

API("boot") void demo_boot(void) {
  static const double at[] = {1.86, 3.65, 7.09, 10.12, 14.12, 18.1, 21.2, 24.93, 28.5, 50.3, 145.1, 434, 868, 1296, 2440, 5800};
  n_res = 16;                                              // an antenna for nearly everything
  for (int i = 0; i < n_res; i++) { res[i].fr = at[i] * 1e6; res[i].rr = 44 + i * 5 % 17; res[i].q = i < 9 ? 14 : 9; }
  sim_before_sweep = connect;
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
API("tick") void demo_tick(uint32_t ms) { if ((int32_t)(ms - sim_now) > 0) sim_now = ms; sweep_once(); dt_ui_draw(REDRAW_PLOT); }
API("tap") void demo_tap(int x, int y) {
  if (DT_CFG_FLAGS & DT_FLAG_ROT_ALT) { q_touch_y = x; q_touch_x = LCD_WIDTH - 1 - y; }
  else { q_touch_x = y; q_touch_y = LCD_HEIGHT - 1 - x; }
  q_touch_phase = 1;
  act_now(OP_TOUCH);
}
API("jog") void demo_jog(int d) { q_btn = (d > 0) != !!(DT_CFG_FLAGS & DT_FLAG_ROT_ALT) ? EVT_UP : EVT_DOWN; act_now(OP_LEVER); }
API("push") void demo_push(int held) { q_btn = EVT_BUTTON_SINGLE_CLICK; q_release = held ? EVT_BUTTON_DOWN_LONG : EVT_BUTTON_SINGLE_CLICK; act_now(OP_LEVER); }
API("connect") int demo_connect(int what) { if (what >= 0) chosen = what; connect(); return now_on; }
// The page's shortcuts: a menu row, opened as if it was tapped
API("open") void demo_open(int n) {
  static const struct { uint8_t view, row; } go[] = {{V_MENU, M_CHECK}, {V_MENU, M_MULTI}, {V_ADV, A_SMITH}, {V_MENU, M_CABLE},
                                                     {V_ADV, A_FILTER}, {V_ADV, A_CHOKE}, {V_MENU, M_CAL}, {V_MENU, M_SETTINGS}};
  if (n < 0 || n >= (int)(sizeof go / sizeof go[0])) return;
  dt_go(go[n].view, go[n].row); dt_select(); demo_start();
}
API("screen") const void *demo_screen(void) { return fb; }
API("turned") int demo_turned(void) { return !(DT_CFG_FLAGS & DT_FLAG_ROT_ALT); }
API("view") int demo_view(void) { return U.view; }
