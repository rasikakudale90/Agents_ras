# DESIGNTOKENS.md — Visual System & Motion Specification

**Product:** Agentic To-Do Application  
**Status:** Reference-led implementation specification; Product Owner approval required before UI implementation  
**Primary visual reference:** [Nexa AI — Smart Assistant Dashboard, Nodus Labs / Dribbble](https://dribbble.com/shots/27200082-Nexa-AI-Smart-Assistant-Dashboard)  
**Reference image:** [Published Dribbble preview](https://cdn.dribbble.com/userupload/47118204/file/15d3dc25aacabd991a9b33a78da9306d.png?resize=2048x1536&vertical=center)  
**Product and behavior authority:** `SRS_ras.md`  
**Implementation authority:** `AGENTS.md`  

> **Intent:** Recreate the reference's visual composition and atmosphere as closely as practical: restrained left history rail, slim top utility strip, pale cool-to-warm canvas, centered glossy blue orb, centered welcome message, four compact action tiles, and a wide floating composer. Replace only the reference product's content/actions with the approved V1 task-management experience. Do not reproduce its unrelated image/video generation features. This is a visual adaptation, not a claim of access to the original Figma file or source design tokens.

---

## 1. What is verified vs. inferred

### Verified directly from the published Dribbble page

- Published palette: `#EDEFF6`, `#A8D1E5`, `#8CAFB3`, `#050B18`, `#2B3759`, `#3A648C`.
- The creator describes the design as glassmorphism with soft gradients and responsive behavior.
- The shot visibly uses a pale blue/warm-pink ambient background, a dark glossy blue orb, a left conversation/history rail, a slim top bar, a centered welcome block, four two-column quick-action tiles, and a wide bottom prompt composer.
- The published description frames it as a unified AI interaction/workflow dashboard.

### Inferred for implementation (not original source values)

The original font, exact CSS, component dimensions, grid measurements, breakpoints, shadow blur, radii, animation curves, 3D mesh/material, and responsive mobile layouts are not published. All numeric tokens below are our implementation values selected to reproduce the visible design character. Do not describe them as the original designer's exact values.

**Visual reference priority:** match composition, hierarchy, negative space, orb scale/placement, soft lighting, and surface treatment before polishing minor details.

---

## 2. Design principles

1. **Reference fidelity:** keep the same visual grammar and proportions; do not reinterpret it as a generic admin dashboard.
2. **Task-first utility:** the application must still read as a useful task manager, not a chatbot landing page.
3. **Quiet premium:** generous whitespace, precise alignment, fine borders, restrained shadows, low-contrast ambient gradients.
4. **No AI clichés:** no purple/neon gradients, sparkles, robot illustrations, glowing blobs, excessive glass cards, random charts, or fake productivity metrics.
5. **One product, two modes:** Classic and Agentic share the same shell, tokens, navigation language, and task data.
6. **Motion with meaning:** animations reflect real interaction or agent execution state; never fabricate progress.
7. **Mobile is designed first:** compose at 360px before scaling up.

---

## 3. Published palette and semantic tokens

### 3.1 Source palette — preserve these values

| Source token | Hex | Use |
|---|---|---|
| Mist | `#EDEFF6` | Cool pale neutral / background tint |
| Sky | `#A8D1E5` | Orb lighting, ambient blue, soft emphasis |
| Sage | `#8CAFB3` | Very restrained secondary accent |
| Ink | `#050B18` | Main text / deepest contrast |
| Slate | `#2B3759` | Dark navy controls, icons, selected states |
| Ocean | `#3A648C` | Primary blue action / links / active states |

Do not change the source palette casually. Product status colors below are semantic additions, not part of the published palette.

### 3.2 App semantic colors

```css
:root {
  color-scheme: light;

  /* Canvas and surfaces */
  --color-canvas: #F7F9FC;
  --color-canvas-mist: #EDEFF6;
  --color-surface: rgba(255, 255, 255, 0.82);
  --color-surface-solid: #FFFFFF;
  --color-surface-soft: #F4F6FA;
  --color-surface-hover: #EEF3F8;

  /* Text */
  --color-ink: #050B18;
  --color-text: #111827;
  --color-text-secondary: #536176;
  --color-text-muted: #778397;
  --color-text-on-dark: #FFFFFF;

  /* Brand / actions */
  --color-primary: #3A648C;
  --color-primary-hover: #2F587F;
  --color-primary-pressed: #2B3759;
  --color-primary-foreground: #FFFFFF;
  --color-navy: #2B3759;
  --color-sky: #A8D1E5;
  --color-sage: #8CAFB3;

  /* Borders */
  --color-border: rgba(43, 55, 89, 0.12);
  --color-border-strong: rgba(43, 55, 89, 0.20);
  --color-border-focus: #3A648C;

  /* Functional status — additions for task usability */
  --color-success: #287A59;
  --color-warning: #A96B21;
  --color-danger: #B54747;
  --color-info: #3A648C;
}
```

Status must always include text/icon/shape, never color alone. Do not use sage as the only success indicator.

### 3.3 Background and surface gradients

The reference visibly combines cool blue light on the left with a faint warm blush on the right. The values below are calibrated approximations:

```css
:root {
  --gradient-workspace:
    radial-gradient(ellipse 48% 62% at 8% 44%, rgba(168,209,229,.28), transparent 72%),
    radial-gradient(ellipse 42% 58% at 94% 45%, rgba(242,205,211,.24), transparent 74%),
    linear-gradient(118deg, #F5FAFD 0%, #F7F9FC 52%, #FCF7F8 100%);

  --gradient-orb-fallback:
    radial-gradient(circle at 31% 24%, #D6F3FF 0%, #79C5ED 13%, #287BB8 31%, #104878 56%, #061B3A 79%, #020916 100%);

  --gradient-glass:
    linear-gradient(145deg, rgba(255,255,255,.92), rgba(255,255,255,.66));

  --gradient-primary:
    linear-gradient(135deg, #3A648C 0%, #2B3759 100%);
}
```

Rules:
- Canvas stays very light; no large saturated panels.
- Warm blush is atmospheric only; never use it as a primary brand color.
- Use the orb as the strongest saturated color accent.
- Glass is a surface treatment, not a reason to blur every card.
- Provide solid opaque fallbacks if `backdrop-filter` is unavailable.

---

## 4. Typography

The Dribbble source does not identify its font. Use this as our chosen implementation system, not an extracted original font:

- **Primary:** Geist Sans variable, via `next/font` where available.
- **Fallback:** `Inter, ui-sans-serif, system-ui, sans-serif`.
- **Monospace:** Geist Mono only for optional technical trace metadata, never normal task content.

| Role | Size / line height | Weight | Notes |
|---|---|---:|---|
| Welcome display | `clamp(2rem, 4vw, 2.75rem) / 1.12` | 550–600 | Similar scale to reference; one restrained blue phrase |
| Page title | `1.625rem / 1.2` | 550 | Classic workspace |
| Section title | `1.125rem / 1.35` | 550 | Task groups |
| Card / task title | `0.9375rem / 1.45` | 450–550 | Readability over visual weight |
| Body | `0.9375rem / 1.55` | 400 | Main copy |
| Supporting | `0.8125rem / 1.5` | 400 | Helper text |
| Caption | `0.75rem / 1.4` | 450 | Timestamps / metadata |
| Button | `0.875rem / 1` | 550 | Sentence case |

Typography rules: no heavy bold dashboard look; avoid all-caps; do not italicize the entire welcome headline; maintain clear contrast and comfortable line lengths.

---

## 5. Layout geometry and composition

These measurements are implementation targets inferred from the screenshot, not source CSS values.

### 5.1 Desktop app frame

- App occupies viewport (`min-height: 100dvh`); reference-like rounded outer frame is optional only if it does not waste usable viewport space.
- Sidebar/history rail: target `232–252px`; fixed on desktop.
- Top utility bar: `58–66px` high.
- Main workspace: flexible, centered; `max-width: 1180px`.
- Main horizontal padding: `clamp(20px, 3vw, 48px)`.
- Welcome content column: `min(100%, 650px)`.
- Agent welcome content begins below top bar with generous whitespace; do not vertically center so low that composer is pushed below fold.
- Composer: `min(100%, 760px)`; visually anchored below quick actions.

### 5.2 Agent welcome composition — match this order

1. Small top utility strip.
2. Centered 3D orb above the headline.
3. Welcome headline with one blue-highlighted phrase.
4. One concise supporting sentence.
5. Four action tiles in a two-column × two-row grid.
6. Wide rounded composer below the tiles.

Desktop target dimensions:
- Orb canvas: `112–148px` square, visually dominant but not oversized.
- Orb-to-headline gap: `26–34px`.
- Headline-to-subtitle gap: `8–12px`.
- Subtitle-to-quick-action gap: `28–36px`.
- Action grid gap: `12–16px`.
- Tile height: `54–66px`.
- Grid-to-composer gap: `18–24px`.
- Composer min-height: `76–92px`.

Quick action tiles use a small dark-blue circular/icon mark at left, short label, and subtle trailing affordance. Keep them white, thin-bordered, lightly elevated, and compact. Do not make four large marketing cards.

### 5.3 Sidebar and top bar

Desktop sidebar:
- Quiet pale/white translucent rail, separated by a hairline border.
- Top area: neutral product wordmark placeholder (no invented brand/logo), optional app version omitted in product UI.
- Conversation list is only in Agent mode; Classic navigation contains only Tasks and Agent (when enabled).
- A clear New Chat action, search only if supported and useful.
- Recent conversations are short text rows, not colorful cards.

Top bar:
- Slim, visually quiet.
- Left: page/mode context only if needed.
- Right: small status/settings controls; no fabricated profile identity or notifications.
- Do not copy reference's fictitious user name, email, version, browser chrome, or decorative notification icons.

### 5.4 Classic task workspace

Reuse same canvas, rail, top bar, typography, borders, and button language. Classic mode is not a set of dashboard metric cards.
- Page title and one primary Add Task action.
- Compact search and filter/sort row.
- Clean task rows/groups with enough breathing room.
- No charts, streaks, task completion score, calendar, kanban, projects, or unsupported dashboard widgets.
- Task list should be the dominant content, not the orb.

---

## 6. Spacing, shape, border, elevation

4px base spacing scale:

```css
:root {
  --space-1: 4px; --space-2: 8px; --space-3: 12px;
  --space-4: 16px; --space-5: 20px; --space-6: 24px;
  --space-8: 32px; --space-10: 40px; --space-12: 48px;
  --space-16: 64px; --space-20: 80px;

  --radius-xs: 6px; --radius-sm: 9px; --radius-md: 12px;
  --radius-lg: 16px; --radius-xl: 22px; --radius-2xl: 28px;
  --radius-pill: 999px;

  --shadow-tile: 0 3px 12px rgba(30, 54, 82, .055), 0 1px 2px rgba(30,54,82,.035);
  --shadow-panel: 0 8px 28px rgba(28, 48, 74, .075);
  --shadow-floating: 0 18px 48px rgba(28, 48, 74, .12);
  --shadow-orb: 0 22px 38px rgba(23, 67, 108, .20), 0 5px 14px rgba(23,67,108,.14);
  --focus-ring: 0 0 0 3px rgba(168, 209, 229, .55);
}
```

Rules:
- Prefer 1px borders + restrained shadow over heavy elevation.
- Tiles: radius `12–16px`; composer: `18–24px`; app sheets: `20–24px`.
- Avoid nested rounded cards inside rounded cards.
- Avoid thick borders and high blur values.

---

## 7. True 3D Agent Orb and floating objects

**Important technical distinction:** GSAP is a timeline/animation engine, not a 3D renderer. Use **Three.js** to render actual 3D geometry and **GSAP** to animate the scene. The SRS approves GSAP but does not currently list Three.js; this specification therefore proposes Three.js as the single additional rendering dependency required by the user's explicit request for genuine 3D. Add it only after dependency review/approval under `AGENTS.md`.

### 7.1 Scene implementation

- Create one isolated client-only scene component, dynamically imported with SSR disabled (e.g. `AgentOrbScene`).
- Use Three.js directly; do not add React Three Fiber or Drei unless a later measured need justifies them.
- Scene is decorative and independent from task/chat business logic.
- Use one sphere mesh with custom or layered physical material, a subtle rim light, soft environment lighting, and transparent canvas background.
- The orb should appear like the reference: deep ocean-blue glass, luminous cyan-blue highlight from upper-left, darker lower-right edge, soft contact shadow beneath.
- No visible wireframe, star field, particles, neon rings, or sci-fi HUD.
- Keep scene geometry/material count very low; cap device pixel ratio (target max 1.5–2), dispose renderer/geometries/materials on unmount.
- Provide a CSS gradient orb fallback if WebGL is unavailable or the device is constrained.

### 7.2 Floating 3D accents

The reference's main 3D object is the orb. The requested extra floating objects are a restrained extension, not an excuse to clutter the scene:
- At most 2–3 small abstract forms near the orb: a translucent rounded cube, a small glass bead, and/or a thin curved ring segment.
- Keep them low contrast, smaller than 15–20% of orb diameter, and outside the headline/tile/composer reading area.
- Show them only as subtle depth cues; no floating task icons or random emoji.
- Idle: almost imperceptible drift, no orbiting swarm.
- Working: accents move through a slow, controlled arc around the orb to suggest activity; no chaotic spinning.
- Mobile: reduce to orb only if GPU/performance budget requires.

### 7.3 GSAP scene states

GSAP controls transforms/rotation/position of Three.js objects. Use one scoped GSAP context/timeline and clean it up on unmount.

| UI state | Scene behavior |
|---|---|
| Idle | Slow float of orb (small vertical movement, ~5–7s loop), subtle rotation; accents nearly still |
| Agent working | Orb illumination gently increases; slow rotation; accents move in a measured arc |
| Tool executing | One short restrained pulse at the real tool-start event; no perpetual pulse |
| Waiting for confirmation | Motion settles; show clear confirmation UI, not an animated success state |
| Completed | One gentle settle/pulse, then idle |
| Error / aborted | Stop active timeline and settle to a still state; communicate status in text |
| Reduced motion | Static orb; no scene motion; retain visual clarity |

Do not animate the same property with GSAP and Framer Motion simultaneously. GSAP owns the 3D scene only.

### 7.4 Accessibility and fallback

- Canvas is decorative: `aria-hidden="true"`, no focus target.
- Pair every state with readable text outside the canvas.
- `prefers-reduced-motion: reduce` disables GSAP timelines and floating accents.
- Respect page visibility; pause scene when tab hidden or component off-screen.
- WebGL context failure must not break Agent mode; render CSS orb fallback.
- Do not block initial input while the 3D bundle loads; show fallback immediately, enhance progressively.

---

## 8. Agent-working scribble animation

A custom, hand-drawn SVG stroke is the secondary activity signature. It should look like a restrained pen mark, not a spinner or generic AI sparkle.

- Draw 1–2 irregular SVG paths, stroke `#3A648C` or `#A8D1E5`, width `1.5–2px`, rounded caps, no fill.
- Animate `stroke-dasharray` / `stroke-dashoffset` using GSAP (no paid DrawSVG plugin required).
- Place beside a short status label near the orb or current tool activity card.
- Animate only when a real agent run/tool call is active.
- Stop/settle on completion, error, abort, or confirmation-required state.
- The UI label must describe an actual event, e.g. “Working”, “Checking pending tasks”, “Creating task”, “Waiting for confirmation”.
- Never show invented percentages, fake step counts, or simulated progress.
- SVG is `aria-hidden`; a separate `role="status"` / polite live region announces meaningful status changes.
- Reduced motion: show a static stroke or status dot.

---

## 9. Responsive breakpoints and behavior

Mobile-first; these are project breakpoints, not claimed original Nexa breakpoints:

| Token | Width | Layout |
|---|---:|---|
| Base | 360–639px | Mobile single-column; no persistent sidebar |
| `sm` | 640px | Larger mobile / small tablet |
| `md` | 768px | Tablet; optional compact rail if space permits |
| `lg` | 1024px | Desktop rail + top bar |
| `xl` | 1280px | Full desktop composition |

Mobile rules:
- At 360px, top bar + main content; sidebar becomes drawer/sheet or compact bottom navigation.
- Agent welcome: orb around `76–96px`; heading `28–32px`; 2×2 tiles only if labels fit, otherwise stack full-width tiles.
- Composer spans available width, uses safe-area padding, and remains usable with the virtual keyboard open.
- Conversation history opens as a sheet/drawer; never squeeze it into a narrow permanent rail.
- Task filters may move into a bottom sheet; task actions remain reachable.
- Touch targets target at least `44×44px`.
- No horizontal scroll, hover-only behavior, fixed-height clipping, or scroll hijacking.
- Keep native scrolling on mobile; do not enable Lenis on touch devices by default.

Desktop rules:
- Sidebar target width `232–252px`; main content remains centered.
- Composer and main content maintain comfortable maximum widths.
- No second permanent sidebar or unnecessary split panes.

---

## 10. Motion system and library ownership

| Tool | Exclusive responsibility |
|---|---|
| Three.js | Actual 3D orb and 2–3 optional floating geometry accents |
| GSAP | 3D scene timelines and SVG scribble draw-on animation |
| Framer Motion | UI-level transitions: dialogs, sheets, small list/element transitions, state feedback |
| Lenis | Optional desktop-only smooth scrolling after core UX; never required for functionality |

```css
:root {
  --motion-fast: 140ms;
  --motion-base: 220ms;
  --motion-slow: 360ms;
  --ease-standard: cubic-bezier(.2, .8, .2, 1);
  --ease-emphasized: cubic-bezier(.16, 1, .3, 1);
}
```

- Buttons/hover: 120–180ms; dialogs/sheets: 180–260ms; pane transitions: 220–360ms.
- Prefer opacity and transform; do not animate layout dimensions on every frame.
- No long intro; user can interact immediately.
- Do not apply two animation libraries to the same DOM property.
- Lenis is optional and must be disabled for reduced motion and mobile-native scroll contexts.
- Honor `prefers-reduced-motion` globally.

---

## 11. Component visual states

Every interactive component must define: default, hover (where applicable), focus-visible, pressed, disabled, loading, error, and success/selected states as relevant.

- **Quick action tile:** white translucent surface, thin border, small navy icon badge, concise label, subtle hover lift.
- **Composer:** white/near-white surface, rounded, thin border, restrained shadow; text first, controls secondary; no fake attachment/voice/tool toggles.
- **Task row:** clean white/transparent row, fine divider, checkbox, title, priority/due metadata, subtle contextual actions.
- **Tool activity card:** compact status surface with action label, real status, and safe summary; no raw JSON by default.
- **Confirmation card:** clearly distinct, high clarity; destructive action requires explicit confirm/cancel.
- **Dialogs/sheets:** solid readable surface; glass blur optional only behind overlay.

---

## 12. Accessibility and visual QA

- Semantic HTML, correct heading order, keyboard-operable controls, visible focus ring.
- Icon-only controls require accessible names.
- Dialogs/sheets trap and restore focus correctly.
- Contrast is measured on rendered gradient/surface combinations, not guessed from hex values.
- Priority, due, completed, error states never rely on color alone.
- Support 200% zoom, screen readers, reduced motion, safe-area insets, and touch interaction.
- The 3D canvas is decorative and never contains required information.

### Design acceptance checklist

- [ ] Agent welcome composition follows the reference order and relative hierarchy.
- [ ] Palette uses the six published colors with restrained semantic extensions.
- [ ] Background is pale blue-to-warm-white; no neon/purple AI aesthetic.
- [ ] Orb is a real 3D object with a graceful non-WebGL fallback.
- [ ] Floating accents remain subtle and limited to 2–3 objects maximum.
- [ ] Scribble animation is event-driven and stops truthfully.
- [ ] Classic mode looks like the same product and remains task-first.
- [ ] 360px mobile layout is intentionally designed.
- [ ] Reduced motion, keyboard, contrast, and screen-reader behavior pass.
- [ ] No unsupported features or invented product identity appear.
