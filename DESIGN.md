# Saffron Vale — design identity

Palette chosen with an Adobe Leonardo-style contrast pass (accessible pairs on
dark panels) and a warm "lantern festival at dusk" theme in the spirit of the
theme-factory catalogue:

- `--ink: #1d1430` deep plum for panels and outlines (contrast on cream > 12:1)
- `--cream: #fff6e3` primary text on ink
- `--saffron: #ffb340` lantern amber — quest markers, route, highlights
- `--ember: #ff6b4a` vehicle paint, warnings, sunset accents
- `--teal: #2ec4b6` water, stamina, secondary markers
- `--leaf: #57a773` meadows and success states
- `--rose: #ef476f` health and festival bunting

Type: system rounded stack (`"Trebuchet MS", "Segoe UI", system-ui`) so the
game ships zero font files and makes zero network requests. Headings are
bold, letter-spaced, uppercase; HUD text stays sentence case at 13–15px.

Layout rules (Impeccable-style audit applied before screenshots):
- Quest tracker top-left, vitals bottom-left, minimap top-right, clock and
  weather under the minimap — nothing overlaps the centre of the world.
- Every panel: ink at 82% opacity, 2px saffron-tinted border, 14px radius,
  soft shadow; text never sits directly on the bright grass.
- The hero, scooter and landmark signs are drawn large with dark outlines so
  they stay readable when a screenshot is shrunk to a contact sheet.
- Route and objective markers use saffron + a dark halo, never colour alone:
  they also carry a diamond shape and a distance label.
