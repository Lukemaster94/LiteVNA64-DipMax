# Design

- **Screen:** 320 x 480, upright, ports on top. Status bar at the top, keys along the bottom.
- **One big number first**, then a word for it (GREAT, GOOD, FAIR, POOR), then the details.
- **Themes:** PURPLE (standard), NIGHT, PHOSPHOR. All colours come from the theme table in
  `vna_modules/dt_screens.c`. Do not write colours into a screen.
- **Colour never stands alone:** a rating always has a word or number beside it.
- **Font:** Atkinson Hyperlegible, in the sizes of `vna_modules/dt_fonts.c`. New sizes cost flash.
- **Input:** everything works by touch and by jog. A short push selects, a push of 0.6 s goes back,
  2 s takes a screenshot.
- **Texts** are short, in plain English, with a German entry. The simulator checks that they fit.
