# NewYear 2027 — "A Surprise For You" · System Design

Owner: Ali Hassan (Mr.Crystal) · Target: mobile-first, girls-first aesthetic (romantic, joyful, dreamy)
Hosting: GitHub Pages (static, zero build). Repo: mrcrysta1/NewYear2027

## 1. Architecture (static, modular, no bundler)
```
index.html        shell: 5 scenes + canvases + share sheet
css/style.css     design tokens, typography, scene layouts, transitions, keyframes
js/effects.js     Canvas engine (fireworks, hearts, confetti, sparkle trail)  -> window.Effects
js/app.js         Scene controller, personalization, countdown, typewriter, share, audio -> window.App
```
Load order: style.css → effects.js → app.js (defer). No frameworks, no build step.

## 2. Visual system
- Palette (CSS vars): --rose #ff5c8a, --blush #ffd1dc, --gold #ffd36e, --violet #7b2cbf, --midnight #0b0620 → #1a0b3d gradient, --glass rgba(255,255,255,.08)
- Fonts (Google): "Great Vibes" (romantic script headline), "Playfair Display" (elegant serif), "Poppins" (UI body)
- Motion: 400–900ms ease (cubic-bezier(.22,1,.36,1)), scene cross-fades, 3D gift-box lid flip, shimmer text, floating hearts. Respect prefers-reduced-motion.
- Mobile: 100dvh, safe-area insets, 44px min touch targets, no horizontal scroll, full-width cards.

## 3. Scenes (state machine in app.js) — DOM ids are the contract
1. `#scene-gift`     Pulsing 3D gift box "Tap to open your surprise 💝" → lid flies off, confetti burst → scene 2
2. `#scene-reveal`   "Happy New Year 2027" script shimmer, `#greet-name` ("Dear {name}"), `#typewriter` rotating wishes, fireworks + hearts behind
3. `#scene-wishes`   Horizontal swipe cards `.wish-card` (CSS scroll-snap), each with emoji + romantic/joyful wish
4. `#scene-countdown` Countdown to 2027-01-01 00:00 local (`#cd-days #cd-hours #cd-mins #cd-secs`); when passed → "It's 2027! 🎆" + mega burst
5. `#scene-share`    "Send this surprise to someone you love": `#share-name` input, `#share-from` input, `#btn-whatsapp`, `#btn-copy`, `#share-link` preview. Footer "With love, Ali Hassan · Mr.Crystal"

Nav: `#btn-next` floating "Continue ✨" button (hidden on scene 1), dots `#scene-dots`. Scenes have class `.scene` and `.is-active`.
Canvases: `#fx-fireworks` (fullscreen fixed, z 0), `#fx-hearts` (fixed, z 1). Content z 2+.
Audio: `#btn-music` toggle (Web Audio synthesized soft chimes/pad, NO external mp3). Starts only on user gesture.

## 4. Personalization (URL)
`?to=Name&from=Sender` → greet-name = "Dear Name", footer line "Sent with love by Sender". Defaults: to="Beautiful Soul", from="Ali Hassan (Mr.Crystal)". Sanitize (textContent only, max 40 chars).

## 5. JS contracts
window.Effects = {
  init({fireworksCanvas, heartsCanvas}),   // sizes to dpr, handles resize
  startFireworks(intensity=1), stopFireworks(),
  burst(x, y, {count, colors}),             // single explosion at CSS px
  megaBurst(),                              // 2027 moment
  startHearts(), stopHearts(),              // floating 💗 particles rising
  confetti(x, y),                           // gift-open burst
  sparkleTrail(enabled)                     // pointer sparkle trail
}
window.App: self-initialising on DOMContentLoaded; owns scenes, countdown, typewriter, share, audio.

## 6. Delivery
git init → gh repo create mrcrysta1/NewYear2027 --public → push main → enable Pages (branch main, root) → https://mrcrysta1.github.io/NewYear2027/
