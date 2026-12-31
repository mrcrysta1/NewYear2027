# 🎁 A New Year 2027 Surprise · by Ali Hassan (Mr.Crystal)

A romantic, joyful, mobile-first New Year greeting experience. Open the gift, watch the fireworks, read the wishes, count down to 2027, and send a personalised surprise to someone you love.

**Live:** https://mrcrysta1.github.io/NewYear2027/

## ✨ Features
- 3D gift box opening with confetti burst
- Canvas fireworks (incl. heart-shaped bursts), floating hearts, sparkle trail
- Shimmering "Happy New Year 2027" reveal with typewriter wishes
- 12 swipeable glass wish cards
- Live countdown to 2027 with a mega-burst at midnight
- Personalised links: `?to=Name` (sender is always Ali Hassan). Visitors with no name are asked their name on arrival.
- Separate creator page (`create.html`) with WhatsApp share, copy link, native share, preview
- Festive Web Audio soundtrack (chord pad + bell melody + upbeat kick/shaker groove, no audio files) that starts when the gift opens, haptics
- Optional real song: drop `assets/song.mp3` and it plays instead of the built-in music (see `assets/README.txt`)
- Fully responsive, safe-area aware, respects reduced-motion

## 🔗 Personalise
Recipients never see a form. Create links on the private creator page:

**Creator page:** https://mrcrysta1.github.io/NewYear2027/create.html

It produces links like:
```
https://mrcrysta1.github.io/NewYear2027/?to=Ayesha
```

## 🛠 Stack
Pure HTML + CSS + vanilla JS. Zero build step. Hosted on GitHub Pages.
See `DESIGN.md` for the system design and module contracts.

## 📂 Structure
```
index.html      recipient experience (4 scenes)
create.html     creator page: build & share a personalised link
css/style.css   design tokens, layout, transitions
js/effects.js   canvas particle engine (window.Effects)
js/app.js       scene controller, countdown, audio (window.App)
js/create.js    link builder & sharing for create.html
```

Made with 💖 for New Year 2027.
