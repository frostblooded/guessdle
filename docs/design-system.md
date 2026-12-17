# Design system: Paper cut and Night band

What Guessdle looks like. The maintainer picked "Paper cut" on 2026-12-17, with "Night band" as its dark theme and red for wrong guesses. Where to put things and how much weight they get is in `docs/design-guidelines.md`; this file says how they look. The tokens live in `src/styles.css` (one `light-dark()` value each), so use the Tailwind names below, never raw hex in components.

The idea: cut paper on a table. A torn band of coloured paper runs across the top of every page, holding the header and the page title. Everything below sits on cream paper as rounded cards and buttons that are lifted off the page by a solid edge, not a blur.

## Colours

| Token (Tailwind)             | Paper cut (light)           | Night band (dark)        | Use                           |
| ---------------------------- | --------------------------- | ------------------------ | ----------------------------- |
| `background`                 | `#f6f2e6` cream             | `#141a29` navy           | the page                      |
| `foreground`                 | `#1d2433` ink               | `#f6f2e6` cream          | text                          |
| `card`                       | `#fffdf6` paper             | `#1f2638`                | cards, chips, inputs          |
| `muted` / `muted-foreground` | `#efe7d1` / `#585f70`       | `#262e44` / `#aab1c4`    | quiet fills and text          |
| `border`                     | `#e4dbc0`                   | `#2c3550`                | dividers, dashed empty states |
| `input`                      | `#1d2433`                   | `#7a84a0`                | the 2 px field outline        |
| `band` / `band-foreground`   | `#f4d23c` yellow / ink      | `#2b3360` indigo / cream | the torn band                 |
| `primary`                    | `#2f5fd0` blue              | `#3d68e6`                | the one main button, links    |
| `destructive`                | `#b8342b`                   | `#c63d33`                | delete, leave                 |
| `correct`                    | `#145c33` green, white text | same                     | right guess                   |
| `partial`                    | `#f4d23c` yellow, ink text  | same                     | close guess                   |
| `incorrect`                  | `#c63d33` red, white text   | same                     | wrong guess                   |
| `sticker`                    | blue, white text            | yellow, ink text         | the tilted Day sticker        |
| `coral`                      | `#f0645a`                   | same                     | the logo's second tile        |
| `scrim`                      | ink at 55%                  | same                     | the dim behind dialogs        |

Inside the band (`.site-header`, `.band-head`) the tokens switch: `foreground`, `muted-foreground`, `card` (chips), `lift` and `primary` take the band's own values, so the same components read on yellow and on indigo. In dark, the band's primary is yellow with ink text.

Result tiles are the same in both themes so shared screenshots match, and their lightness differs (dark green, mid red, light yellow; green and red keep at least 1.5:1 between them) for colour-blind players. Never show a grade by colour alone where a test or a screen reader needs it: the grade class (`correct`, `partially-correct`, `incorrect`) stays on the tile.

## Type

- Fredoka, self-hosted (`@fontsource/fredoka`), weights 400, 500 and 600. `font-bold` is 600; there is no 700.
- Sentence case everywhere. No `uppercase`, no wide letter-spacing (party codes are the one exception). Titles are tight: `text-game-title` (4.5rem, game name on desktop), `text-page-title` (2.25rem), `text-heading` (1.25rem).
- At most three sizes on a page (guidelines).

## Shape and depth

- Radius: `rounded-lg` (14 px) for buttons, inputs and small tiles, `rounded-xl` (20 px) for cards, dialogs and big tiles, `rounded-full` for pills and badges.
- Lift: a solid edge under the shape, `shadow-lift` (`0 4px 0 var(--lift)`). The edge colour is a darker shade of the shape: set `[--lift:var(--primary-lift)]` (or `correct-lift`, `partial-lift`, `incorrect-lift`, `destructive-lift`) on coloured shapes; paper shapes use the default. Pressed buttons sink: `active:translate-y-0.5 active:shadow-lift-sm`.
- No borders on cards: paper on paper is separated by the lift. Borders are for dividers, inputs (2 px `input`) and dashed empty states.
- `shadow-float` (a soft blur) is only for things floating over the page: menus, popovers, dialogs.

## Components

- **Band**: the header always sits on the band. A page's first `PageHead` or `GameHead` carries `band-head`, which extends the band behind it, full width, and tears its bottom edge (`--torn`). Pages without one get the torn edge on the header itself. Don't put anything but the title, its lede and its actions in the band.
- **Buttons** (`src/components/ui/button.tsx`): `default` is the filled blue main action, lifted; `outline` is a paper chip, lifted (icon buttons on the band); `secondary` a quiet muted fill; `ghost` for quiet and risky icons (give up, reset); `destructive` lifted red; `link`.
- **Pills**: two-way choices (Typing | Selecting, tabs) are pills: the chosen one is solid ink (`bg-foreground text-background`), the others paper chips.
- **Inputs**: paper fill, 2 px ink outline, `rounded-lg`, 48 px tall for the guess box.
- **Cards**: `Card`, lifted paper, `rounded-xl`, no border. The guess form itself sits on the page with no card around it.
- **Board tiles**: lifted rounded tiles, coloured by grade; column titles are small quiet labels above, not dark slabs.
- **Day sticker**: a tilted (-6°) `sticker` card next to the game's actions on the band: "Day" small over the number big.
- **Logo**: four tiles (green, coral, paper, blue with a "?") and "Guessdle" in Fredoka 600.

## Checking

- Look at every change with `npm run shot`, in both themes, on phone and desktop, with a few guesses on the board.
- `tests/e2e/theme.spec.ts` checks contrast (WCAG AA) in both themes for the header on the band and the main controls. It cannot see the band behind a `band-head` (painted on `::before`), so check text there by hand. Keep text at 4.5:1: blue on yellow needs the band's darker blue, and white on green, red or blue tiles keeps to the shades above.
- The design canvas with every page mocked up: <https://claude.ai/artifact/XHa9QqNn9dSjSrmHHZbswS>.
- The same system as a browsable design system artifact (tokens, fonts, brand book) for designs made outside the repo: <https://claude.ai/artifact/EtXjigzYHDuYHVSXkFZfgu>. This file and `src/styles.css` win if they differ.
