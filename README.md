# Dhruti Panchani – Dietitian & Fitness Coach

One-page website: a free BMI and calorie calculator (Mifflin-St Jeor), how it works, client stories, and a consultation booking form that sends requests over WhatsApp.

Live: https://dhruti.jaghitlabs.com/

## Before sharing the link

1. **Contact details:** open `js/main.js` and fill in the `SITE` settings at the top:
   - `whatsapp`: Dhruti's number with country code, digits only (for example `91` followed by the 10-digit number). Until this is set, the WhatsApp buttons open WhatsApp's share screen and booking requests don't reach anyone.
   - `phone`, `email`, `instagram`: shown in the footer. Empty values are hidden.
   - `formEndpoint` (optional): a form service URL that also receives each booking as JSON.
2. **Client stories:** the section is hidden until real reviews arrive. In `index.html`, replace the three placeholder cards in `#stories` with real reviews (shared with each client's permission) and delete the `Placeholder` tags. Then remove `hidden` from the three elements marked `data-stories`: the section, the nav link and the footer link.

## Stack

Plain HTML, CSS and JavaScript, with no build step.
- [Three.js 0.170](https://threejs.org/) (ES module via import map) for the 3D hero in `js/hero3d.js`.
- [GSAP 3.12.5](https://gsap.com/) + ScrollTrigger for entrance, scroll and result animations.
- Hero motion: the headline words rise in, with a marker under "Just for You". The example-result card cycles three sample people (computed with the calculator's own formulas) and pauses when off screen. The main button has a light sweep and leans towards the cursor on desktop. On phones and tablets the 3D scene sits above the headline.
- Interactive 3D: hovering (desktop) or tapping the apple, broccoli or dumbbell makes it bounce and spin and shows a label (Nutrition, Home food, Fitness). If nobody has touched the scene after a few seconds, the apple hops once with a hint. Label text is in the `INFO` list in `js/hero3d.js`.
- Three.js loads only when the hero is about to be seen, and never with data saver on or on 2G/3G. Those visitors get `img/hero-still.webp`, a still of the same scene.
- `img/og.jpg` is the preview picture shown when the link is shared on WhatsApp, Instagram and other apps.
- The calculator shows BMI on the WHO and Asian scales, plus a daily macro split (Dhruti's 55% carbs, 20% protein, 25% fat).

Hosted on GitHub Pages (branch `main`, root) behind Cloudflare at `dhruti.jaghitlabs.com`.

When you change `css/style.css` or a file in `js/`, raise the `?v=` number on its link in `index.html` so browsers don't keep the old copy.
