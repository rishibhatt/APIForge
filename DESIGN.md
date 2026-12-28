# APIForge design system

Calm developer SaaS on warm paper. Colour comes from two paintings (sky and ember), not from the interface.
Values live in `src/styles/variables.css`. This file says what they are for.

## Colour

| Role | Token | Use |
|---|---|---|
| Paper | `--color-surface`, `--color-surface-container-*` | Page and panels. White (`-lowest`) for fields and cards that sit on art. |
| Ink | `--color-on-surface`, `-variant`, `-subtle` | Text. Primary buttons are ink on light and paper on dark. |
| Blue | `--color-primary` | Links, focus, selection. Never a fill for a large area. |
| Ember | `--ember*` | The AI orb, the ring round spec fields, the outline of AI buttons, scores and progress, one home card, Roast, and the support button and panel. Nothing else. |
| Methods | `--color-method-*` | HTTP method chips and status text, at 12% tint. |

- The workspace, its report pages and Roast start dark. Every other page starts light. The toggle's choice is kept separately for each side (`src/lib/theme.ts`). `.dark` is warm charcoal, never blue-black.
- Roast pages (`html[data-zone="roast"]`, `.roastZone`) swap blue for ember. Paper and ink stay.
- Use tokens. Raw colours are allowed only where CSS variables do not reach: share images, the canvas card, icons, the manifest.
- No violet, neon, gradient text or glow.

## Type

- `--font-display` (Newsreader, 400): h1, h2 and large numbers.
- `--font-body` (Hanken Grotesk, 400 to 600): everything else. 600 is the heaviest weight.
- `--font-mono` (JetBrains Mono): paths, code, method names and the workspace's request fields. Never for labels, counts, dates, sizes, placeholders or the field where a visitor pastes a link. Numbers that must line up use the body font with `tabular-nums`.
- 13px is the smallest text for reading. 12px is only for 20px chips and method names; code blocks may use 12.5px.
- Sentence case. Only HTTP methods and severity chips are uppercase. No eyebrow labels, no italic headings.

## Art

- Files: `public/images/home/`. `.pageArt` puts the sky (ember on Roast) behind a page head and fades it into paper.
- Text over art uses ink or `-variant`, never `-subtle`.
- The footer is the ember painting under stepped blocks with a white link panel.

## Roast

- The result is a tall card (`RoastCard`, data from `cardOf`) on a dark ember stage (`RoastStage.module.css`): one unbroken `--band-ember` ground from paper to night, the score inside a 272px orb on `--orb-haze` (a glow with no edge, never a frosted shape), then a persona for its worst habit in the serif, the fact behind it, and the APIForge lockup with the address. It looks the same in both themes.
- The verdict runs centred across the top. Under it the card and the clip are one row from 1280px: same height, same corners, filling the stage edge to edge. The clip's caption is centred on paper above the picture, big enough to read in a screenshot, with only sound and shuffle on the picture. Sharing sits centred under the row, and the written roast comes last. Below 1280px the clip leads and the card follows. Long paths are shortened in captions.
- The score rolls up digit by digit (`RollingScore`) when the card comes into view.
- Under the stage the result uses the entry page's own sections: the three images to save, then three fixes at most. Path by path suggestions stay on `/auto-fix/[id]`.
- Every figure on it comes from the report. Invented examples say so on the card.
- Share images (`renderCard`: wide, square, story) and the link preview (`ogCard`) draw the same card, with `public/images/home/orb.jpg` as the still orb.
- The home page's `CardRow` uses the same shell for four cards: a swipe row below 1100px, four across above. They read as posters: one centred line, one object, one quiet line, and a lot of empty ground. The orb runs through them (small on the first, thinking on the third, large with the score on the fourth); the second is a `--band-dusk` sky over plain text. No tables, no code, no invented figures.
- Shared links carry a signed copy of the report (`shareToken.ts`).
- The docs header row appears only after a 401 or 403, or while it holds a value.

## Shape

- Buttons: actions on a page are pills (`Button` size `page`, 44px, or the page's own pill class). Controls inside the workspace and tables, icon buttons and copy buttons on code blocks use `--radius-sm`. "Open a spec" in the nav keeps 10px, to fit inside the bar.
- Native selects drop the system arrow and draw `--select-arrow`, 10px from the right edge.
- Fields: 18 to 20px radius, orb on the left, one round `SendButton` on the right: grey and disabled while empty, ink when ready, an ember light while working, a check when done. Progress text takes the place of the hint, so nothing moves.
- A rejected field turns deep ember, shakes once and shows `FieldError` under it: what happened, then the fix. It goes when the visitor types. No toast.
- Panels: `--radius-lg`. Chips: `--radius-xs`. Hairline borders or a soft shadow, not both.
- The floating nav is 64px tall, 12px from the top. Sticky bars start at `--header-h`.

## Motion

- Snippets from the transitions.dev skill live in `src/styles/transitions.css` (`t-*` classes).
- `useTabsPill` moves a tab highlight, `usePresence` keeps a closing panel mounted, `shake()` marks a rejected field.
- `ScoreGauge` is the only dial and `Meter` the only bar. Both are rows of fine ticks that fill once when seen. Colour follows position (`--score-ramp`); `plain` is one colour, for amounts that are not scores.
- `AiOrb` states: idle, thinking, streaming. One live orb per view, apart from the home card row. Sample chips carry an 18px `still` orb; no other button does. `ThinkingLine` is the only loading text for AI work. `ThinkingTrace` lists the steps of the wait, then folds to "Thought for 9s"; it never shows the model's reasoning.
- The assistant is the orb alone, floating bottom right. Hover or keyboard focus opens "Ask AI about this endpoint" to its left; on touch screens the label stays open. The workspace leaves 96px at its foot so the orb never sits on the last control. On phones it is a 44px "Ask AI" pill at the right end of the bottom bar.
- The support button is a disc; its label opens on hover or focus. Below 1400px it leaves while the page scrolls down and returns on scroll up, and on phones it starts hidden.
- Anything that generates uses the `ai` button with `t-lit`: a neutral pill whose hairline carries an ember light, going fully ember on hover and focus.
- On phones the explorer is a drawer from the left. Its button turns into the close mark; the scrim, Escape and a left swipe close it too. The request line stays under the header.
- Toasts are one pill at the bottom centre with a small glass ball for the state. Never repeat an error the field already shows.
- Everything stops under `prefers-reduced-motion`. Focus rings appear at once.

## Layout

- Check 320, 375, 414, 768 and 1440px. No sideways scroll, 44px touch targets, 16px inputs on phones.
- `globals.css` sets the 44px floor for buttons, selects, summaries and inputs on phones and touch screens, at zero specificity. A control inside a line of text opts out with `min-height: 0` and widens its hit area with `::after` or padding.
- Support, hubs and reports use a 1120px container with 24px gutters. Articles and other reading columns are narrower.
