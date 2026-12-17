# SPACE ZONE website

Static landing page, no build step. Double-click `index.html` to open it.

| What to change | Where |
| --- | --- |
| Texts, sections, links | `index.html` (each section starts with a `=====` comment) |
| Colors, fonts | variables at the top of `css/style.css` |
| Hero background | replace `assets/img/hero.webp` |
| Screenshots | `assets/img/gallery/` |
| Weapon icons | `assets/img/weapons/` |
| Hero gameplay loop | `assets/video/hero.mp4` |
| Bestiary 360° sprites (6x4 frames, 400 px each) | `assets/img/bestiary/` |
| Devlog entries | `index.html`, section `DEVLOG` |
| Ukrainian and Polish texts (English is in `index.html`) | `js/i18n.js` |
| Animations (stars, lightning, lightbox) | `js/main.js` |

The folder is outside `Assets/`, so Unity does not import it and it never gets into game builds.
