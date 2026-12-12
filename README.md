# Dhruti Panchani – Dietitian & Fitness Coach

One-page website: a free BMI and calorie calculator (Mifflin-St Jeor), how it works, client stories, and a consultation booking form that sends requests over WhatsApp.

Live: https://dhruti.jaghitlabs.com/

## Before sharing the link

1. **Contact details:** open `js/main.js` and fill in the `SITE` settings at the top:
   - `whatsapp`: Dhruti's number with country code, digits only (for example `91` followed by the 10-digit number). Until this is set, the WhatsApp buttons open WhatsApp's share screen and booking requests don't reach anyone.
   - `phone`, `email`, `instagram`: shown in the footer. Empty values are hidden.
   - `formEndpoint` (optional): a form service URL that also receives each booking as JSON.
2. **Client stories:** in `index.html`, replace the three placeholder cards in `#stories` with real reviews (shared with each client's permission), then delete the `Placeholder` tags.

## Stack

Plain HTML, CSS and JavaScript, with no build step.
- [Three.js 0.170](https://threejs.org/) (ES module via import map) for the 3D hero in `js/hero3d.js`.
- [GSAP 3.12.5](https://gsap.com/) + ScrollTrigger for entrance, scroll and result animations.

Hosted on GitHub Pages (branch `main`, root) behind Cloudflare at `dhruti.jaghitlabs.com`.
