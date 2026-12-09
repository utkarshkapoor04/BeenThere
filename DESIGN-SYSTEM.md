# Been There design system · v1.0

The single reference for how Been There looks and behaves. Tokens live in `design-tokens.css`, components in `components.css`, and `styleguide.html` shows every piece rendered. Open it in a browser to check any change.

## 1. Direction: the "all three" blend

| Source | What we take | Where it shows |
| --- | --- | --- |
| **A · Editorial** | Fraunces headlines, generous whitespace, numbered eyebrows ("02 — How it works"), hairline rules, italic pull quotes, text links with arrows | Everywhere: this sets the base rhythm |
| **B · Human** | Navy + marigold brand, real photography, story cards, the dashed circle motif, warm and calm surfaces | Hero, stories, mentors, parents |
| **C · Playful** | Terracotta energy, the "pop" button with a hard shadow, stickers on photos | Student-facing moments only, at most one per screen |

**Rules that keep the blend coherent**

1. One primary CTA per screen. Marigold fill is reserved for it.
2. C elements (pop button, stickers, tilt) never appear in parent sections, forms or the footer.
3. Parent content always sits on calm surfaces (sage or white) with no stickers and no motion.
4. Only real, verified people and facts. Anything not yet verified uses the `bt-placeholder` component, which must never reach production.
5. No emoji as icons. Use one SVG icon set (Lucide, 2 px stroke) and hide decorative icons from screen readers.

## 2. Colour

Raw palette (`--bt-*`) feeds semantic tokens (`--color-*`). Components use only semantic tokens.

| Token | Value | Use | Contrast on paper |
| --- | --- | --- | --- |
| `--color-text` | #1D2B4F navy | Body, headings, secondary buttons | 13.6:1 |
| `--color-text-muted` | #4A5675 slate | Supporting text | 7.1:1 |
| `--color-text-subtle` | #5F6A85 | Placeholders, captions | 5.3:1 |
| `--color-text-accent` | #9A5A08 amber 700 | Highlighted words, eyebrows, links | 5.3:1 |
| `--color-text-energy` | #B4472F terracotta | Playful accents (students) | 5.3:1 |
| `--color-cta` | #F2A541 marigold | Primary button **fill only**; never as text on light | 6.8:1 with navy text |
| `--color-bg` | #FFFCF7 paper | Page | — |
| `--color-surface` | #FFFFFF | Cards, inputs | — |
| `--color-surface-alt` | #EEF3FF sky | Alternating sections | — |
| `--color-surface-calm` | #E6EFE8 sage | Parent sections | — |
| `--color-surface-warm` | #FFF3E0 | Badges, highlights | — |
| `--color-surface-inverse` | #1D2B4F | Footer, dark bands | — |
| `--color-border` | #E7E2D6 stone | Hairlines, card borders | decorative |
| `--color-border-strong` | #8A8478 | Input borders | 3.6:1 (meets 1.4.11) |
| `--color-success` / `-bg` | #1F7A4D / #E7F4EC | Success messages | 5.2:1 |
| `--color-error` / `-bg` | #B3261E / #FCEBEA | Errors | 6.4:1 |

Today's site uses marigold for highlighted words, which fails contrast (2.0:1). Switch those to `--color-text-accent`.

## 3. Typography

- **Display and headings:** Fraunces 600, with italic 500 for quotes. **Body and UI:** Inter 400/500/600/700. Both are already loaded by the current site, so there are no new dependencies.
- Fluid sizes (375 px → 1440 px): display 40→68, H1 34→54, H2 28→42, H3 20→26, quote 22→30, lead 18→20, body **17**, small 15, caption/label 13.
- Line height: display 1.08, headings 1.18, body 1.6. Eyebrow labels are uppercase with 0.09em tracking.
- Reading width is at most 60–70 characters (`--container-narrow` 720 px for long text).
- Never set body text below 15 px or form inputs below 16 px (smaller inputs make iOS zoom in).

## 4. Spacing

4 px base: `--space-1` 4 · 2 8 · 3 12 · 4 16 · 5 24 · 6 32 · 7 48 · 8 64 · 9 96 · 10 128.
Section padding `--section-y` scales 64→112 px. Use space-7 (48) between a section header and its content, space-5 (24) between related items.

## 5. Grid and containers

| | Mobile < 768 | Tablet 768–1023 | Desktop ≥ 1024 |
| --- | --- | --- | --- |
| Columns | 4 | 8 | 12 |
| Gap | 16 | ~24 | 32 |
| Page side padding | 20 | ~32 | 48 |

Containers: wide 1320 (hero, photo rows) · default 1160 · narrow 720 (parent guide, FAQ, policies).

## 6. Radii

xs 4 (badges) · sm 8 (small controls) · md 12 (inputs, alerts) · lg 20 (cards, photos) · xl 28 (feature panels) · pill (buttons, chips).

## 7. Shadows and borders

Hairline `1px #E7E2D6` separates content (A). Shadows: sm (avatars), md (raised cards), lg (hover, menus). `--shadow-pop` (4px 4px 0 navy) is for C elements only. Focus ring: 3 px white gap + 3 px navy (`--focus-ring`), visible on every interactive element.

## 8. Buttons and CTA states

| Variant | Class | Use |
| --- | --- | --- |
| Primary | `bt-btn bt-btn--primary` | The one main action (students: "Join a circle") |
| Secondary | `bt-btn--secondary` | Second pathway ("Become a mentor") |
| Dark | `bt-btn--dark` | Navy emphasis, e.g. parent CTA on light surfaces |
| Pop | `bt-btn--pop` | Student hero/final CTA only (C) |
| Text link | `bt-link` | Tertiary ("Read the parent guide →") |

Sizes: sm 40 · **md 48 (default)** · lg 56. States: hover (darker fill / fill-in), active (1–3 px press), focus-visible (ring), disabled (50% opacity, not-allowed), loading (`.is-loading` + `aria-busy="true"`, spinner, label kept for screen readers).

## 9. Cards and containers

`bt-card` (facts) · `--raised` (feature) · `--calm` (parents) · `--warm` (highlights) · `--interactive` (whole card clickable: lifts 3 px, has focus-within ring) · `bt-story` (photo 4:3 + quote + person) · `bt-step` (numbered, hairline top) · `bt-panel` (one big message) · `bt-portrait` (4:5 photo + caption: name, role, company, years) · `bt-avatar` · `bt-placeholder` (dashed, labelled, never in production).

**Variety rule:** no section should be a row of identical cards. Alternate panels, split layouts, lists, quotes and photo rows.

## 10. Form fields and input states

`bt-field` > `bt-label` + control + `bt-help` / `bt-error`. Controls: `bt-input`, `bt-select`, `bt-textarea` (48 px min, 16 px text), `bt-check` (22 px box), `bt-segmented` (role picker), `bt-chip` (field multi-select with `aria-pressed`).

States: default (stone-500 border) · hover (navy border) · focus-visible (navy border + marigold halo) · invalid (`aria-invalid="true"`, red border, error text linked with `aria-describedby`, shown on blur or submit, never while typing) · disabled · success (`bt-alert--success`, `role="status"`).

Mark optional fields "(optional)"; don't put asterisks on required ones. Labels always stay visible above fields, never only as placeholders.

## 11. Navigation and footer

- **Nav** (`bt-nav`): sticky, translucent paper, gains a hairline once scrolled (`.is-scrolled`). Desktop ≥ 1024 px: logo · 4 anchor links (How it works, For parents, For mentors, FAQ) · primary CTA. Below 1024 px: logo · small CTA · 44 px menu button that opens `bt-nav__sheet` (`aria-expanded`; closes on Escape, on link tap and on outside tap). Includes a skip link (`bt-skip`).
- **Footer** (`bt-footer`): navy. Brand line · Explore · Join (Students / Parents / Mentors) · Contact (email, WhatsApp, privacy policy). Every link must lead somewhere real; items without a real destination are left out, not linked to `#`.

## 12. Responsive breakpoints

Mobile-first. `480` large phones · `768` tablet · `1024` laptop (nav switches) · `1280` desktop · `1440` wide. Test at 375, 390, 430, 768, 1024 and 1440. No horizontal scroll at any width; photos use `aspect-ratio` + `object-fit: cover` so they don't shift the layout while loading.

## 13. Motion

Durations 120 / 200 / 320 ms, ease-out `cubic-bezier(.2,.8,.2,1)`. Motion only for feedback (press, hover, open/close, loading). No parallax, no scroll-triggered reveals of key content. `prefers-reduced-motion` sets all durations to 0 and stops looping animation.

## 14. Pre-launch checklist (from UI UX Pro Max)

- [ ] Text contrast ≥ 4.5:1 (large ≥ 3:1); UI borders ≥ 3:1
- [ ] Visible focus on every control; tab order matches visual order
- [ ] Touch targets ≥ 44 × 44 px with ≥ 8 px between
- [ ] No emoji icons; decorative SVGs `aria-hidden="true"`
- [ ] All images have meaningful `alt` (people: name and role)
- [ ] Headings in order (one H1); `<main>` landmark + skip link
- [ ] Forms: visible labels, errors next to the field, loading and success states
- [ ] Reduced motion respected
- [ ] 375 / 768 / 1024 / 1440 checked; no horizontal scroll
- [ ] No placeholder or unverified claim visible in production

## 15. Adopting it in the current site

`index.html` keeps working unchanged. To adopt, link `design-tokens.css` and `components.css` in `<head>`, then move one section at a time to `bt-` classes. Old variables map like this: `--ink → --color-text`, `--ink-soft → --color-text-muted`, `--sun → --color-cta` (fills) or `--color-text-accent` (text), `--sun-soft → --color-surface-warm`, `--sky → --color-surface-alt`, `--paper → --color-bg`, `--line → --color-border`. Remove the old `:root` block only after the last section has moved.
