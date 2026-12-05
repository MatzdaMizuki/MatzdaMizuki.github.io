# Snooker (p5.js + Matter.js)

A simplified snooker game from the University of London *Graphics Programming* module. Play it at https://matzdamizuki.github.io/snooker/

- **Physics:** Matter.js handles ball collisions, cushions and friction; gravity is switched off for a top-down table.
- **Cue:** place the white ball inside the D, then drag back and release. The drag length sets the power (capped so shots stay realistic).
- **Rules:** potted reds leave the table, potted colours are re-spotted, and potting two colours in a row shows a warning.
- **Demo setups:** keys 1-3 give different ball layouts; keys 4-6 use bigger pockets and place balls near them, which makes testing easy.
- **Extension, Ghost Rival:** every shot is recorded, and pressing G replays the previous shot with a semi-transparent ghost ball.

Files: `sketch.js` (game), `physics.js` (Matter.js setup), `libraries/` (p5.js, Matter.js).
