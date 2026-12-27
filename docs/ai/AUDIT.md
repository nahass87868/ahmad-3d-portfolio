# AUDIT: ahmad-3d-portfolio (2026-12-23)

Hallmark audit of the built site at `3c0c699`. The stack view was later removed (`74c7af9`, code equal to `9e61d7b`); the audit was made with the grid as the default, so its findings stand. **A01 to A04 are fixed in P9A-AUDIT-FIXES (DELIVERED)**; the text below describes the state before that fix.

## 0. How this was checked

- **Screens:** 360x740, 390x844, 844x390, 820x1180, 1024x768, 1280x800, 1440x900, 1920x1080, 2560x1440. Dark and light at 390 and 1440.
- **States:** filters, index view, the four shading modes, pie menu, Shift+D overlay, keyboard tabbing, phone menu and appearance sheet, privacy, not-found, no-JS, reduced motion, and all 16 project pages on desktop and phone.
- **Tools:** Hallmark linter (static + rendered), own measurement scripts, smoke test.
- **Limits:** headless Chromium with software GL. No real phone, GPU, Safari or Firefox. Animation timing and 3D smoothness are **unverified**.

Evidence tags: **[M]** measured, **[S]** seen in screenshots, **[C]** read from code, **[J]** my judgement.

## 1. Verdict

The engineering underneath is solid. The design on top reads as a template.

The site owns things no template has: real wire/clay/final passes, turntables, a 3D wordmark, a Blender viewport switcher. Around them sits the standard generated-portfolio kit: numbered mono labels, "Available" dot, local clock, skill pills, a three-step process, arrows and middle dots. The first screen never says "3D artist" and shows none of the work.

## 2. Ranked findings

Fix column: **Style** = CSS or values only. **Layout** = markup or structure. **Content** = words or images, needs Ahmad's OK.

### P0: broken for visitors

| ID | Finding | Evidence | Where | Fix |
|---|---|---|---|---|
| A01 | Light mode: "PORT FOLIO" is nearly invisible, **1.14:1** against the page (dark: 15.3:1). | [M] median letter pixel, 1440 | `src/hero/hero-3d.js:83` (`CLAY_LIGHT`), lights at :62. Protected. | Style |
| A02 | Phone project pages: the floating "× Close" and "01 / 06" pills sit **on top of body text**. On desktop the close button covers content too (privacy "Last updated"). | [S] every phone project page viewed | `css/style.css:1582-1625` | Style |
| A03 | **8 of 12 videos are vertical or square** (3 at 1080x1920, 5 square) but all are forced into a 16:9 black box. Vertical ones become a thin strip on a phone. | [M] file sizes, [S], [C] | `css/style.css:1444-1449` | Style + Layout |
| A04 | Sharing the **home link shows no picture**: no `og:image` on the home page. Project share pages have one. | [M] built HTML | `index.html:8-14`, `tools/build-site.mjs` | Layout |

### P1: why it looks generated

| ID | Finding | Evidence | Where | Fix |
|---|---|---|---|---|
| A05 | First screen: name, "PORT FOLIO", a slogan. **No role, no work, no action.** `SITE.role` is used only in page titles. | [C] [S] | `js/script.js:32, 2294` | Layout |
| A06 | **Eyebrow labels** on every section (`■ 01 / Selected works · 16`), plus 01/02/03 numbering on principles, skills and process. | [S] [C], gate 54 | `js/script.js:536-600`, `css/style.css` | Layout |
| A07 | **Tracked monospace capitals** everywhere small: nav, chips, meta, clock, buttons, footer, even the email address (73 uppercase items on desktop, mostly 11px). | [M], gates 64, 67 | `css/style.css:134, 988, 1276` | Style |
| A08 | **Template furniture:** orange "Available" dot, "Syria time" clock, typing slogan with caret, `↗` on links, `Category · 2026` under all 16 cards. | [S], gates 63, 66 | `js/script.js:32-58, 521-534` | Content |
| A09 | About, Skills and Contact are **walls of text and hairlines**. One 900px screen holds 152 words (limit about 80). No renders in any of them. | [M], gate 58 | `js/script.js:62-129` | Content |
| A10 | The **same shape repeats:** three columns for principles, then skills, then process, plus 15 tool pills. | [S], gates 3, 9 | `js/script.js:562-575` | Layout |
| A11 | **Generic copy.** Each project has a description and details that say the same thing; 13 of 16 mention "lighting". Only the real-estate booth is specific. "I make things feel", "Clarity over noise" could be anyone. | [M] [J] | `content/works.js`, `js/script.js:62-90` | Content |
| A12 | **Grid crops cut the work.** Phone cards are 4:5, so a 16:9 image keeps about 45% of its width. Portrait images lose similarly in desktop landscape cards. | [M] [C] | `js/polish.js:82-112` | Layout |
| A13 | **Weak thumbnails:** Asus is a black hexagon; Smartwatch is mostly black and cut off. | [S] source files | `images/thumbs/` | Content |
| A14 | **Project pages are an image dump:** full-width stacks up to 12,000px (Soap), portrait renders taller than the screen, no pacing, comparison or captions. | [M] [S] | `js/script.js:587-627` | Layout |
| A15 | Your best proof is buried: wire/clay/final (6 projects) and turntables (4) are invisible from the home page. | [C] [J] | `content/works.js` | Layout |

### P2: craft

| ID | Finding | Evidence | Where | Fix |
|---|---|---|---|---|
| A16 | Headings arrive as **hollow outlines** and fill late: 1.2s hold, then a per-letter wipe. A long title takes about 3.5s to fill. The pull quote over the portrait is hard to read meanwhile. | [C] [S] | `js/script.js:238-242, 1060-1071`, `css/style.css:234-285` | Style |
| A17 | **Intro cost:** at least 2s curtain once per session (0.8s on repeats), including on a shared project link, then a 4.4s home hero sequence. | [C] [S] | `js/premium.js:26-27`, `js/script.js:241` | Style |
| A18 | Theme and colour **pills float over content** bottom-right on every desktop and tablet screen. | [S] | `css/style.css` dock rules | Layout |
| A19 | **Lone last card** in the grid (Blue Mall). | [S] [M], F20 | `js/polish.js` grid rules | Layout |
| A20 | Index view: category and year are very faint, and the hover preview covers titles. | [S] | `css/premium.css` | Style |
| A21 | Cursor shows a crosshair with **live X/Y coordinates**. | [S], gate 66 | `js/script.js:801-848` | Style |
| A22 | Small controls: viewport buttons 28x24, Grid/Index and phone header buttons 36px tall. Passes the 24px minimum, under 44px. | [M] | `css/style.css:1944` area, `js/polish.js` | Style |
| A23 | Videos have **no poster**, so there is no picture until the file answers. | [C], gate 28b | `js/script.js:485-487` | Content |
| A24 | Layout shift score **0.15 to 0.19** on load (two runs); the largest jump (0.09 at 2.4s) is the hero mounting. Probably hidden by the curtain (**unverified**). | [M] local server | `src/hero/hero-3d.js` mount | Layout |
| A25 | Privacy and not-found are bare. A wrong URL gets GitHub's default 404 (no `404.html`). | [S] [M] | `js/script.js:628-640` | Layout |

### P3: housekeeping (stable ground for the build)

| ID | Finding | Evidence |
|---|---|---|
| A26 | **Styles live in 8 layers:** `style.css` (346 rules), `premium.css` (58), and injected by polish (73), 3D hero (19), extras (15), hero fallback (14), about photo (4), planes (3). `polish.js` overrides `style.css` cards, so editing one file often does nothing. | [M] |
| A27 | **No scale:** 107 `!important` declarations, 23 font-size declarations, 21 transition times, 18 z-index values, 9 radii, 55 colour literals outside tokens, no spacing tokens (75 off-grid values). | [M] static |
| A28 | Stale comments: `style.css` points to `src/config/schemes.ts`, which does not exist; `script.js` says "no build step, no dependencies". | [C] |
| A29 | A developer timing overlay is open to visitors (Shift+D, five logo taps, `?debug=1`). | [C] [S] `js/script.js:1970, 2206` |
| A30 | 2560x1440 logs WebGL texture errors. May be software GL only (**unverified**). | [M] |
| A31 | Material mode: after an instant jump to Works, hero letters were drawn over the filters. Not reproduced with wheel scrolling (**unverified**). | [S] once |

## 3. Screen by screen

- **Curtain:** clean, but repeats the name and slogan the hero then repeats again.
- **Header:** the standard logo / links / buttons bar with tiny capitals. The viewport switcher is distinctive; it is absent on phone.
- **Hero:** dark is strong as an object, empty as information. Light fails (A01). At 1920 the content runs 101px from the edge with no width cap.
- **Works grid:** the best screen. Images carry it. Hurt by crops, weak thumbs, repeated meta, lone last card. Six filters for 16 items; two filters hold one project each.
- **Index view:** good idea, faint secondary text. The phone version is clean.
- **Shading modes:** real personality. Wireframe hides every thumbnail: fine as a joke, costly if a client lands in it.
- **Pie menu:** opens cleanly, on-theme. Keep.
- **Project page:** strong title and lead, then Discipline / Year / Tools labels, then the stack. No role, client or goal.
- **About:** good portrait. Outline pull quote fights it. Three "principles" add little.
- **Skills:** the most template-like screen.
- **Contact:** email and social rows are clear. "Say hi" 3D is a good ending.
- **Footer:** quiet, fine apart from the capitals.
- **Phone:** menu and appearance sheet are clean. Long scroll through text after Works (A09).
- **Tablet and landscape:** no overflow; same issues as desktop.

## 4. What works: keep it

- Text contrast: muted text is 5.7:1 dark, 4.9:1 light (from the tokens), and the scan at 390 and 1440 found no failing text (only decorative ghost letters and an icon). It skips text that is faded out at that moment.
- No horizontal overflow at any of the nine sizes. No page errors, only graphics driver messages.
- Every tab stop checked had a visible outline; no unnamed link or button.
- Reduced motion and no-JS both work.
- No third-party requests in the home load, which matches the privacy text.
- Wire/clay/final slider, turntables, 3D wordmark, viewport switcher. These are the identity.

## 5. Linter

Totals: **69 fail, 80 reflex, 10 warn**. Not covered: CSS injected by JavaScript (static tier).

| Gate | Count | Meaning | Call |
|---|---|---|---|
| 24b | 75 reflex | off-scale spacing | fix as sections are rebuilt |
| 48 | 55 fail | colour literals | tokenise; keep Blender mimic colours as a recorded exception |
| 67, 64 | 4 fail, 2 reflex | tracked caps, mono labels | A07 |
| 7a | 3 fail | pure black (video box) | with A03 |
| 6a, 34 | 1 each | `100vh` hero, `overflow-x: hidden` | S3 |
| 44d, 58 | 1 each | edge gap at 1920, 152 words | S3, S6 |
| 10a, 62 | 1 each | width transition, hidden counter | S2 |
| 19 | 1 fail | em dash in page title | decide; it is your name line |

A raw count is not a quality score: many hits are one habit repeated.

## 6. Stages

Each stage: one task, one zip, one commit; build, smoke, control build, before/after screenshots, linter, second-clone replay.

S1 = P9A-AUDIT-FIXES, pushed. S2 = P9B-LABELS and P9C-SYSTEM, pushed. The work order for S3 to S6 and every open finding is the Queue in `CONTEXT.md` section 8.

| Stage | Scope | IDs | Done when | Needs from Ahmad |
|---|---|---|---|---|
| **S1 Fixes** | light letters, pills over text, video ratios, home share image; add this file as `docs/ai/AUDIT.md` | A01-A04 | light letters at 3:1 or better; no text under pills at 360 and 390; no black bars; home has `og:image` | "go S1" (also approves light-mode colour and light values in protected `hero-3d.js`) |
| **S2 System** | type scale, spacing tokens, sentence-case labels, remove furniture, header, footer, merge card styles into one place | A06-A08, A18, A26-A28 | no tracked caps or eyebrows; visuals otherwise unchanged | OK to drop label text |
| **S3 First screen** | role, one line, one action, work visible; width cap | A05, A17 | role, work and action visible at 1280x800 and 390x844 | pick 1 to 3 renders (or I pick) |
| **S4 Works** | card ratios, thumbnails, order, lone card, index, surface passes and turntables | A12, A13, A15, A19, A20 | no key subject cropped; no orphan | better Asus and Watch stills, if you have them |
| **S5 Project page** | layout with pacing, portrait handling, posters, meta | A14, A16, A23 | every portrait image fits a screen | role/client facts, only real ones |
| **S6 About, Skills, Contact** | cut and recompose, privacy, 404 | A09-A11, A25 | about 80 words per screen | approve before/after wording |

All stages are built on `main` (owner, 2026-12-27; the earlier plan for a `redesign` branch is dropped). Each stage must leave the live site complete.

## 7. Defaults I will use unless you say otherwise

- Keep Archivo, the copper accent, dark/light and the viewport switcher. Drop Space Mono from labels.
- Keep the 3D letters, physics, shaders, curtain, Lenis feel, panel logic and Breakdown slider.
- Keep the custom cursor; remove the X/Y readout.
- Keep the Shift+D overlay and Wireframe behaviour as they are.
- No invented clients, numbers or facts.

## 8. Baseline and not checked

- `npm ci` and `npm run build` passed.
- Smoke on the untouched code: **98 passed, 1 failed** (turntable flick keeps turning after release). `CONTEXT.md` already records this failing on unchanged code in this sandbox. Not re-run.
- Not run: `tests/lenis-checks.mjs`.
- Not checked: real devices, real GPU, Safari, Firefox, screen reader, slow network, the live Pages URL, video playback and the turntable by hand.
