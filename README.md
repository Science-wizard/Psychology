# Psychology — Zero to Hero

**🌐 Live site: https://science-wizard.github.io/Psychology/**

**PsycheLab: a free, beginner-first psychology course as a single static site** — a Gestalt/Bauhaus redesign with a live Gestalt playground, visuals of how thinking works, 10 modules from foundations to mental health, 150 deep-dive concepts, the Five Factor (OCEAN) personality lab, 24 cognitive biases, a brain explorer, famous experiments, a bias quiz and a glossary.

Site lives in `docs/` and is ready for GitHub Pages: **Settings → Pages → Deploy from branch → `main` / `/docs`**. No build step, no dependencies, no CI.

## What's inside

- **⬤ Gestalt Playground** — all 8 Gestalt laws (proximity, similarity, closure/Kanizsa, continuity, figure–ground/Rubin's vase, symmetry & Prägnanz, common fate, connectedness) as flippable live demos, with the 1912→Perls history and why the laws run perception, design and therapy.
- **👁️ Visuals of Thinking** — an attention-spotlight demo (inattentional blindness you can feel), an animated memory pipeline (senses → attention → working memory → long-term → recall), a System 1 / System 2 bat-and-ball interactive, a clickable Plutchik emotion wheel (8 feelings, blends, regulation moves), and a Habit Loop Lab (cue → craving → response → reward circular diagram with auto-cycle).
- **🔍 Seven Lenses & Timeline** — rotate seven psychological perspectives (biological → sociocultural) on one behaviour with what each reveals/misses, plus a 1879→today walked history of the field in ten stops.
- **🔍 Concept Atlas** — 150 landmark concepts in detail across 10 domains (Wundt, Freud's id/ego/superego, phi phenomenon, insight, field theory, neuroplasticity, split-brain, reinforcement schedules, learned helplessness, self-efficacy, Baddeley's working memory, dual-process theory, locus of control, cognitive dissonance, attachment, Vygotsky's ZPD, HEXACO, prospect theory, groupthink, somatic markers, DBT, loneliness, ACT and many more), each with mechanism, example, why-it-matters and a link into its lesson. A clickable domain-orbit map (bubble sized by count) filters the grid; domain chips show counts; search plus a random-deep-dive button. The OCEAN lab now has archetype preset profiles, live per-trait spectrum markers wired to the sliders, facet chips, and a lifespan maturity-principle chart.
- **🎓 Mastery system (100% rule + spaced repetition)** — every lesson ends with a 3-question Knowledge Check and every concept with a 2-question Concept Check (420 authored questions; shuffled options, first-click scoring, instant explanations). The next lesson/concept stays **locked until you score 100%** — miss one and you review and retry. Passing schedules spaced reviews on the forgetting curve (12h → 1d → 3d → 7d → 16d → 35d → 90d; a miss resets to 12h), surfaced in the **Reviews** queue panel. Progress, mastery and review schedules save locally.
- **10 modules, 40 lessons** — Foundations → Brain & Body → Perception → Learning → Memory & Thinking → **Cognitive Biases** → **Personality & the Five Factor Model (OCEAN)** → Social Psychology → Development, Motivation & Emotion → Mental Health & Applied Psychology. Every lesson: plain-English explainer, real-life example, a 2-minute “Try it”, myth-vs-fact, key terms, and its mastery check. Progress saves in the browser.
- **🎭 Five Factor Lab** — OCEAN sliders + live radar chart, high/low trait cards, facets, and what each trait actually predicts. (A learning sketch, honestly labelled — not a clinical test.)
- **🧠 Brain Explorer** — clickable stylised brain: frontal, parietal, temporal, occipital, cerebellum, amygdala, hippocampus.
- **🪤 24 Cognitive Biases** — filterable cards with examples and antidotes, plus a “Spot the Bias” quiz with instant explanations.
- **🔬 Famous Experiments** — Pavlov to the gorilla study, each with its modern critique and ethics lens.
- **📚 Glossary** — searchable vocabulary for the whole course.
- Animated Gestalt mind-field hero canvas (dots group and link around your cursor), rotating thought bubbles, dotted proximity fields, and a Bauhaus poster aesthetic — ink borders, hard shadows, paper cream, vermillion/cobalt/mustard — with Fraunces + Space Grotesk typography.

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
  data.js      curriculum, biases, OCEAN, experiments, glossary, concepts
  quizdata.js  mastery question bank (120 lesson + 150 concept questions)
  app.js       rendering, mastery/SRS engine, labs, quiz logic
  style.css    design system
```

## Disclaimer

Educational content only — not diagnosis or treatment. Struggling? Reach out to a qualified professional or a local crisis helpline.
