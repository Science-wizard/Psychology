# Psychology — Zero to Hero

**🌐 Live site: https://science-wizard.github.io/Psychology/**

**PsycheLab: a free, beginner-first psychology course as a single static site** — 10 modules from foundations to mental health, the Five Factor (OCEAN) personality lab, 24 cognitive biases, a brain explorer, famous experiments, a bias quiz and a glossary.

Site lives in `docs/` and is ready for GitHub Pages: **Settings → Pages → Deploy from branch → `main` / `/docs`**. No build step, no dependencies, no CI.

## What's inside

- **10 modules, 40 lessons** — Foundations → Brain & Body → Perception → Learning → Memory & Thinking → **Cognitive Biases** → **Personality & the Five Factor Model (OCEAN)** → Social Psychology → Development, Motivation & Emotion → Mental Health & Applied Psychology. Every lesson: plain-English explainer, real-life example, a 2-minute “Try it”, myth-vs-fact, and key terms. Progress saves in the browser.
- **🎭 Five Factor Lab** — OCEAN sliders + live radar chart, high/low trait cards, facets, and what each trait actually predicts. (A learning sketch, honestly labelled — not a clinical test.)
- **🧠 Brain Explorer** — clickable stylised brain: frontal, parietal, temporal, occipital, cerebellum, amygdala, hippocampus.
- **🪤 24 Cognitive Biases** — filterable cards with examples and antidotes, plus a “Spot the Bias” quiz with instant explanations.
- **🔬 Famous Experiments** — Pavlov to the gorilla study, each with its modern critique and ethics lens.
- **📚 Glossary** — searchable vocabulary for the whole course.
- Animated neural-network hero canvas, thought bubbles, and a brain-forward dark aesthetic with Fraunces + Space Grotesk typography.

## Run locally

```bash
python3 -m http.server 8000 --directory docs
# open http://localhost:8000
```

Or just open `docs/index.html` in a browser (Google Fonts need internet).

## Structure

```
docs/
  index.html   page structure & sections
  data.js      curriculum, biases, OCEAN, experiments, glossary, quiz data
  app.js       rendering, progress, labs, quiz logic
  style.css    design system
```

## Disclaimer

Educational content only — not diagnosis or treatment. Struggling? Reach out to a qualified professional or a local crisis helpline.
