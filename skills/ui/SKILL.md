---
name: ui
description: Design and build distinctive, production-quality frontend UI (pages, components, landing pages, dashboards) that follows the active brand kit and avoids generic AI-looking design. Use for any visual/frontend work — building or restyling screens, components, layouts, or making something "look better".
---
# ui — on-brand, not generic

Outcome: working UI code that uses the project's design tokens, renders correctly at 390 and 1440 px, and passes an independent design critique.

## Steps
1. **Context.** Active brand in your session context? Read its `tokens.json`, `voice.md`, `brand.yaml`. No brand → use the project's existing styles; none at all → ask once whether to create a brand kit (brand-kit skill) or proceed with a neutral system.
2. **Reuse.** Find the project's component library, CSS approach (Tailwind/CSS modules/etc.) and existing patterns; extend them rather than adding a new system.
3. **Direction before code.** Write 3 lines: the page's single job, the visual hierarchy (what is seen 1st/2nd/3rd), and one deliberate signature move (type scale contrast, a layout break, an illustration style, motion) that fits the brand personality.
4. **Build with tokens only.** No raw hex/px where a token exists. Semantic HTML, visible focus states, labels on inputs, alt text, `prefers-reduced-motion` respected.
5. **Real content.** Use the brand voice for copy (or the copy skill); no lorem ipsum in delivered work.
6. **Render and look.** Screenshot at 390×844 and 1440×900 (browser tooling or the qa skill). Fix overflow, cramped spacing, misalignment, and weak hierarchy you can see.
7. **Critique.** Dispatch the `design-critic` agent with the screenshots, the brand kit path and the page's job — not your reasoning. Fix must-fix items; max 2 rounds.

## Verification
Screenshots at both widths exist and were looked at; contrast of new text pairs ≥ 4.5:1; design-critic has no open must-fix.

## Red flags (generic-AI tells)
Purple-blue gradients by default · everything centered in cards · emoji as icons · identical 3-column feature grids · Inter-everything with no type contrast · shadows on every element · copy like "Unlock the power of…".
