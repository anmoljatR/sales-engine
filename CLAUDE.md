# Vyaparify Reel Engine

The app is in `vyaparify-reel-engine/`. Run tests with `node --test tests/*.test.js`.
Campaign Studio (local): `REVIEW_PORT=4300 REVIEW_DATA=data/phase3-flagship node pilot/phase3-review.js`.

## Finalized template protection

**Locked: F07 The Festive Edit** (`festive-edit`), approved on 2026-12-14.

- Do not redesign, restyle, regenerate, optimise or refactor it, or its approved assets.
- Its files: `src/templates/festive-edit/`, `src/formats/themes/festive-edit.jsx`.
- Changing shared code it uses (`src/formats/`, `src/templates/shared/`) must not change its output.
- Only an explicit request from the user that names F07 unlocks it.

**Locked: F09 Minimalist Perfection** (`minimalist-perfection`), complete campaign approved on 2026-12-15.

- Do not redesign, restyle, regenerate, optimise or refactor it, or its approved assets.
- Its files: `src/templates/minimalist-perfection/`, `src/formats/themes/minimalist-perfection.jsx`, `pilot/output/f09/`.
- Only an explicit request from the user that names F09 unlocks it.

Also protected by the user's instruction, unless the user asks otherwise: L01, F01 (v1 and v2), F02, F04 and F06.

## Rules

- Original merchant photographs only. No invented discounts, offers, reviews, launch claims or features.
- No strikethrough price until the merchant verifies the discount.
- Nothing is approved, published or deployed without the user asking.
- New templates: static keyframes first, stop for approval, then animate.
