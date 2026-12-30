# Portfolio of Tran Cao Quoc Dinh

A static page for GitHub Pages: plain HTML, CSS and JavaScript, with no build step.

| To change | Edit |
|---|---|
| Text, numbers, links | `index.html` |
| Chart values | the `--v`, `--a`, `--b` values beside each number in `index.html`; the outage chart reads `OUTAGES` in `assets/site.js` |
| Colours, type, layout | the variables at the top of `assets/style.css` |
| A project's views | the `.view` blocks inside its `.viewer` in `index.html`; the list beside the screen is built from them |
| Pictures in that list | `assets/img/thumb/<view id>.jpg`, 320×180 |
| Demo videos | `assets/video/` (H.264), with a still of the same name in `assets/img/` |
| Reel order | `assets/video/reel.mp4` and the `data-at` start times in `index.html` |
| Drive replay | `assets/data/urban38.json`: `rows` holds x, y and error bound in decimetres, once per second |

Every view has its own address, for example `/#ecu-drive` or `/#dog-compare`, so a CV or an email can link straight to it.

Two blocks in `index.html` are ready but commented out: the CV button (needs `assets/cv.pdf`) and the thesis video in the "Real robot" section (needs `assets/video/amr.mp4` and `assets/img/amr.jpg`).

To preview, serve the folder (`python3 -m http.server`); the drive replay cannot load from a `file://` page.

## Credits

- Terrain in the three robot dog videos made on it (forest trail, side by side, next robot) and the reel: GrandTour dataset, Robotic Systems Lab, ETH Zurich, adapted by real2dsim. Those videos are shared under CC BY-SA 4.0.
- Drive replay: computed from the KAIST Complex Urban dataset, CC BY-NC-SA 4.0.
- Street scenes in the occupancy pictures: nuScenes, CC BY-NC-SA 4.0.
- Robot models: DeepRobotics.
- Typeface: Archivo, SIL Open Font License (`assets/fonts/OFL.txt`).
