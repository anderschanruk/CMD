# Cardiometabolic Disease website

A real, working website built from the design handoff. Two screens:

- **`index.html`** — the homepage (3D pulsing-heart hero, scroll-driven story, stats, the "what you can do" section, footer).
- **`your-cardiometabolic-age.html`** — the flagship tool: a 6-question quiz that estimates a "cardiometabolic age" and what could move it.

It is a plain static website. No build step, no Node, nothing to install. Just HTML, CSS and JavaScript.

## How to look at it on your own machine

Open a terminal in this folder and run:

```
powershell -ExecutionPolicy Bypass -File serve.ps1 -Port 8099
```

Then open **http://localhost:8099** in your browser. (Opening `index.html` by double-clicking mostly works too, but the small static server avoids browser quirks with local files.)

## How to put it online

Because it is just static files, you can host it almost anywhere. The simplest:

1. Go to **app.netlify.com** (you already use Netlify).
2. Drag this whole `cmd-website` folder onto the "deploy" area.
3. It goes live on a Netlify URL in seconds. You can attach a real domain later.

## What's inside

```
cmd-website/
  index.html                       homepage
  your-cardiometabolic-age.html    the tool
  assets/
    css/site.css                   design tokens + shared styles
    js/hero.js                     the 3D heart (three.js)
    js/scrolly.js                  the scroll-driven system diagram
    js/reveal.js                   fade-in-on-scroll
    js/tool.js                     the quiz + the risk maths
  serve.ps1                        the tiny local preview server
```

## Good to know

- **Privacy by design.** The tool runs entirely in the visitor's browser. Nothing they type is saved or sent anywhere. That is a deliberate trust feature, stated on screen.
- **The maths.** The "cardiometabolic age" uses a published, peer-reviewed model (Framingham general cardiovascular risk profile, D'Agostino et al., 2008). It is framed throughout as an educational estimate, never a diagnosis.
- **British English, no em dashes,** calm and credible tone, per the house style.
- **Fonts** load from Google Fonts. For production you may want to self-host them (faster, more private). The handoff README notes this too.
- **The sponsor** is still a generic placeholder ("an independent science foundation") in the footer. Drop in the real NNF name/logo there when ready.

## Not yet built (referenced but optional)

"Know your numbers", "What the science says", and a full "About" page are linked but not designed yet. They should follow the same tokens and style.
