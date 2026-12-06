# VOLT Drop 01
Scroll-driven landing page for a fictional sneaker brand (portfolio concept). Vite + vanilla JS + GSAP/ScrollTrigger + Lenis.

## 1. Run locally
    npm i
    npm run dev

## 2. Add shoe frames
Without frames the page uses a polished CSS-3D SVG sneaker fallback. For the real 360° spin, put 72 transparent WebP frames (~1000px wide) per colorway at:

    public/frames/lime/shoe-001.webp … shoe-072.webp
    public/frames/ice/…   public/frames/ember/…

Generate from a turntable video (render each colorway separately; use a transparent/alpha source):

    ffmpeg -i turntable.mp4 -vf "fps=24,scale=1000:-1" -c:v libwebp -q:v 80 shoe-%03d.webp

Mobile loads every 2nd frame automatically.

## 3. Deploy to Vercel
(a) Push to GitHub → Import in Vercel → framework Vite → Deploy.
(b) CLI: `npm i -g vercel && vercel --prod`

## 4. Where to edit
- Colors, copy, sold-out sizes, countdown start, frame count: top of `src/main.js` (COLORS, SOLD_OUT, COUNTDOWN_START, FRAME_COUNT)
- Copy/markup: `index.html` — design tokens: `:root` in `src/style.css`
- Replace `[YOUR NAME]` in the footer.

## 5. Reel tips
- `?reel=1` skips the loader, hides the scroll hint, slows scrub smoothing. `?auto=1` auto-scrolls over 18s. Combine: `/?reel=1&auto=1`
- Record at 1080×1920 (mobile emulation) or 1080×1350, 60fps; hide the cursor and use a fresh incognito window.

## Assumptions
Single shared fixed shoe stage drives all sections; colorway change dips/fades the canvas instead of stacking two canvases; frames load in batches (not every-4th-first).
