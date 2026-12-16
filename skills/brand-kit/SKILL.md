---
name: brand-kit
description: Create, import or update a brand kit — colors, type, spacing tokens, logo, and voice — from nothing, an existing brand guide, or existing design tokens/CSS. Use when the user sets up a brand, rebrands, shares a brand guide or style guide, or asks to "use our brand" and no kit exists yet.
---
# brand-kit

Outcome: `~/.ostack/brands/<slug>/` with `brand.yaml`, `voice.md`, `tokens.json` (DTCG) and `assets/`, passing `ostack brand check <slug>`, and set active for this project.

## Steps
1. `ostack brand list`. Reuse or update an existing kit before creating one. New: `ostack brand new <slug> --name "<Name>"`, then fill the files (`ostack brand path <slug>`).
2. Source, in order of trust:
   - **Existing tokens/CSS/Tailwind config** → map values into `tokens.json` exactly; do not "improve" them. Set `source: tokens`.
   - **Brand guide (PDF/site/images)** → extract colors (hex), fonts, logo rules, voice rules verbatim; cite the page. Set `source: guide`.
   - **Nothing** → propose ONE direction from the user's words: a primary, an accent, neutrals (9-step ramp), one heading + one body font (free/web-available), a 4px spacing scale. Explain each choice in one line. Set `source: none`.
3. Semantic layer: `color.text.*`, `color.bg.*`, `color.border.*` reference the palette (`{color.brand.primary}`); components use only semantic tokens.
4. Add every text/background pair actually used to `$extensions.ostack.contrastPairs`; run `ostack brand check <slug>` and fix until AA passes (4.5:1 body text). Adjust lightness, not hue, to keep the brand.
5. `voice.md`: 3–5 tone traits as "this, not that", words to use/avoid, and at least 3 Do/Don't example pairs in the brand's domain.
6. Logo: put files in `assets/`; note clear-space and minimum size in `brand.yaml` if known.
7. `ostack brand use <slug>` in the project; `ostack brand css <slug> > <path>` if the project wants CSS variables.

## Verification
`ostack brand check <slug>` passes `(verified: ostack brand check <slug>)`; every value from a supplied guide/tokens is traceable to its source.

## Red flags
Inventing values when a guide exists · contrast fixed by changing the hue · more than 2 font families · "modern, clean" as the whole personality.

## Autonomous defaults
No guide and no answer → generate the "nothing" direction, mark it `source: none` and list it under Decisions for the human.
