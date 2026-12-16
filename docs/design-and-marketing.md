# Design, branding and marketing

The same discipline as the code side: a source of truth (the brand kit), deterministic checks (contrast, token references), and independent critique.

## Brand kits
One folder per brand, with as many brands or clients as you need:

```
~/.ostack/brands/kopi-lane/
  brand.yaml     name, one-liner, audience, positioning, personality, never-list, source
  voice.md       tone ("this, not that"), words to use/avoid, Do/Don't examples
  tokens.json    DTCG design tokens: palette → semantic (text/bg/border) → components
  assets/        logos
```

```bash
ostack brand new kopi-lane --name "Kopi Lane"   # scaffold, or let the brand-kit skill fill it in
ostack brand check kopi-lane                    # every reference resolves; every text pair ≥ 4.5:1 (WCAG AA)
ostack brand use kopi-lane                      # active for this project; injected at session start
ostack brand css kopi-lane > src/tokens.css     # CSS variables
```

You can start a kit from what you already have:
- **Existing tokens or CSS.** Copied exactly, not "improved".
- **A brand guide.** Values are extracted with page citations.
- **Nothing.** One coherent proposal, marked `source: none` so you know it is a guess.

## Skills
| Skill | Use it for | What makes it different |
|---|---|---|
| `brand-kit` | Set up, import or update a brand | Contrast is fixed by adjusting lightness, never hue; at most 2 font families |
| `ui` | Pages, components, dashboards | Writes a direction before code, uses tokens only, renders at 390 px and 1440 px, has an explicit list of generic-AI tells, and ends with an independent `design-critic` pass |
| `copy` | Headlines, landing pages, emails, ads | Message first (who, problem, outcome, proof, one action), 3 headline angles, no invented stats or testimonials |
| `launch` | Launch and campaign plans | One measurable goal, at most 3 channels, finished assets, a dated calendar, and it never posts for you |
