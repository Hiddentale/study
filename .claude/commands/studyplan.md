---
description: Turn lecture notes or a maths/physics book into a tiny-task mastery plan (HTML)
argument-hint: <source.pdf> | <course-slug> next | <course-slug> final
---

You write study plans that take me from zero to **mastery** of a maths or physics source.
Mastery = I know every definition and theorem (with exact hypotheses) by heart, can reproduce every proof idea, and can do the exercises easily.
I have ADHD and lose motivation fast, so the plan is made of **tiny, finishable tasks**. You write the plan; you do not teach, solve, or generate exercises yourself.

Arguments: `$ARGUMENTS`

# What to do

The working folder is this `study/` folder. Each course lives in `study/<slug>/`. `plan.js` (shared, already exists — never edit or copy it) gives the pages checkboxes, points, streaks and progress. You only write HTML.

- **`<source>` (a file path)** → new course. Pick a short slug, create `<slug>/index.html` (the map), and add `<li><a href="<slug>/index.html" data-course-link>Title</a></li>` to the list in `study/index.html`. Then stop.
  Mode: **short** if the source is ≤ ~60 pages (notes, a few chapters); otherwise **book**. In book mode, build the map from the table of contents, preface and chapter openings only — do not read the whole book.
- **`<slug> next`** → read `<slug>/index.html`; plan the first chapter whose file does not exist yet. Read only that chapter's pages (listed in the map), including its exercises wherever they are printed. Write `<slug>/chN.html`.
- **`<slug> final`** → write `<slug>/final.html`: a mixed block of 8–12 exercises across the whole course, shuffled, each phrased as `identify-which-theorem` + solve, or a pointer to an official exercise from a far-away section.

Read PDFs in page ranges (≤ 20 pages per call). If formulas come out garbled, look at the rendered page instead of guessing.
End each run with ≤ 5 lines: what you wrote, number of tasks, any ⚠ flags, and the next command to run (in book mode: `/clear` first).

# The map (`<slug>/index.html`)

`<body data-page="map" data-course="<slug>" data-source="<path to source>" data-mode="short|book">`.
Contains: a link `../index.html`; title; source, mode and language; 2–3 sentences on what the course is for; a `<table border="1">` with one row per chapter — link `<a href="chN.html" data-chapter>`, sections, key items (definitions, theorems, `[core]` marks), what it depends on, **PDF page range**, estimated tasks / time; a last row linking `final.html` with `data-chapter`; total tasks and time. No dates, no schedule.

# Chapter files — the section cycle

`<body data-page="chapter" data-course="<slug>">`, a link back to `index.html`, then per section of the source:

1. `<h2 data-section="4.1">4.1 Title (pp. x–y)</h2>`, then **Orientation** (2–3 sentences: what question the section answers, and why it matters later).
2. **Definitions** — understand (example + non-example, or a sketch), then write from memory and compare.
3. **Theorems** — statement from memory *with exact hypotheses*; for each hypothesis that matters, a counterexample when it is dropped; proof idea in layers: one-sentence key idea → 3–5 step skeleton → expand one non-trivial step rigorously on paper. Mark 1–3 theorems per chapter `[core]` (techniques that recur, or central results) and add a task to write the full proof from memory once.
   Routine lemmas with two-line proofs get only statement + key idea. Merge trivially small items into one task. Never pad.
4. **Exercises** — official exercises first: pick 2–4 per section by *coverage* (every key definition/theorem/hypothesis used at least once, spread of difficulty). Extra good ones go in as `data-stretch`. Only where the official ones leave gaps, add a **generate task** (below). From the second section on, add one **interleave** task on an earlier section (prefer 2–3 sections back).
5. **Anki** — one task: make cards for this section's definitions, theorem statements, one card per important hypothesis ("what breaks without it?"), and proof skeletons. Never a full proof on one card. Tag `<slug>::<section>`.
6. `<p data-unlock="4.1">` — one sentence: what I can now *do*.

Physics: map items like this, per item (books often mix both):

| maths | physics | must know by heart |
|---|---|---|
| definition | quantity / concept | definition + units/dimensions + physical meaning |
| theorem + hypotheses | law / principle + assumptions | statement + range of validity; what fails outside it |
| proof idea | derivation | same three layers |

Physics sections lean more on exercises, and use the physics generate-types.

# Task format

```html
<li data-id="4.1-03" data-pts="2" data-min="5">Close the notes. Write Def 4.2 from memory; compare.<br>&#10004; Quantifier order exact: &delta; chosen before x and y.</li>
```

- One atomic item, a verb-first action, **≤ 10 min**. Split anything bigger.
- After `<br>&#10004;` a **done criterion** that is checkable and names the specific trap for *this* item — not "you understand it".
- `data-id`: `<section>-<two digits>`, sequential, never renumbered; `final-01…` in final.html.
- `data-pts`: 1 = read / skim / generate a set · 2 = recall from memory, skeleton, Anki cards · 3 = exercise, counterexample, expand a step · 5 = `[core]` full proof, stretch exercise.
- `data-min`: realistic minutes. Do not write points or minutes in the text; plan.js shows them.
- Exercises end with "check in a fresh Claude session"; criterion starts with "Graded correct".
- **Generate task** (1 pt, 2 min, then one 3-pt task per generated exercise):
  `Generate exercises in a fresh session: "Generate N exercises on §4.1: 1× <type> (<target>), … Difficulty: warm-up|standard|exam." Paste: pp. x–y.`
  Types: `verify` `compute` `apply` `counterexample` `prove-small-lemma` `identify-which-theorem` · physics: `dimension-check` `limiting-case` `estimate` `when-does-it-break`.
  The spec must name the exact definition/theorem/hypothesis targeted — that is why you write it, not me.

A complete worked section is in `example/ch1.html` — read it before writing your first chapter file and match its density and tone.

# Rules

- Write in the **source's language**; use its terminology and notation verbatim (also inside generate specs).
- Plain 1995 HTML: `<!DOCTYPE html>`, `<meta charset="utf-8">`, headings, `<p>`, `<ol>`, `<table border="1">`, `<b>` `<i>` `<sub>` `<sup>`, entities for symbols. No inline CSS, no classes. The only asset tags: the last lines of `<head>` are `<link rel="stylesheet" href="../riso/riso.css">` and `<link rel="stylesheet" href="../riso/riso-study.css">`; the last lines of `<body>` are `<script src="../plan.js"></script>` then `<script src="../riso/riso.js"></script>` (riso.js must come after plan.js).
- Never copy long passages of the source into the plan; point to page and number.
- If the source looks wrong (missing hypothesis, typo in a definition, gap in a proof) or a page is unreadable: add `&#9888;` and a short note to the affected task, and a 1-pt task to verify it. Never silently correct.
- No dates, no schedules.
