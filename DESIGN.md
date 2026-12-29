---
name: ASHLEYMC
colors:
  green: "#2c5a35"
  green-deep: "#193a21"
  indigo: "#272b6e"
  butter: "#f5ec94"
  pink: "#cd1a58"
  gold: "#edbd1c"
  white: "#fffdf4"
typography:
  display: { fontFamily: Belleza }
  body: { fontFamily: Albert Sans }
  museum: { fontFamily: Pixelify Sans }
---

# Design

The site is a small museum with painted walls. The pixel museum is the same building.

- **Walls:** every section or page owns one full wall colour through a `wall-*` class, which sets `--wall`, `--ink`, `--soft` and `--mark`. A series keeps the same colour on the site and in the museum.
- **Corners:** panels and buttons round two opposite corners only, taken from Ashley's own card.
- **Type:** Belleza for names and headings, Albert Sans for reading, Pixelify Sans only inside the museum.
- **Art:** never cropped, never covered.
- **No drawn decoration:** the site carries no illustration. Ashley's art and its motifs are never generated or imitated.
- **Motion:** the main moment is a painting resolving from pixels to the real image. It is skipped under reduced motion.
- **Museum:** 16 px tiles, whole-number scaling, all art drawn in code in `src/museum/`.
