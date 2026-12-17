# Design guidelines

How to place and style UI in Guessdle. Every UI change follows these (CLAUDE.md "Working rules"). The look itself is "Paper cut" by day and "Night band" in dark (picked 2026-12-17): its tokens, type and components are in `docs/design-system.md`. These rules decide where things go and how much weight they get; that file decides what they look like.

## Focus

- Each page has one main task, and it gets the most visual weight. On a game page that is the guess input and the guesses already tried. Everything else is quieter and takes less room above them.
- Use at most three type sizes on a page, and make the most important thing the biggest. Use colour and contrast to rank things, not more sizes.
- Keep only one or two prominent (filled) buttons per view. Everything else is outline, ghost or a link.
- On a phone, the main task should start within the first screen. Don't stack page chrome above it.

## Grouping and placement

- Put an action next to the thing it acts on. Controls far from their object get overlooked (the player's "tunnel vision" on the task).
- Group related controls with whitespace first. Use a container (card, border, background) only when whitespace cannot separate the groups, since every box adds clutter.
- Order groups by purpose, not by when the feature shipped. Actions about the current round sit with the round; actions about the game as a whole (past days, party, save, edit) sit with the game's title.
- Within a bar, align primary groups to the start (left) and utility icons to the end (right). Keep each group's position stable when some buttons are hidden for some players.

## Risky actions

- Keep consequential actions (give up, reset, delete, leave) apart from benign ones, with extra space or a different place, and make them look different (quieter style, icon, colour). Never put one right next to the primary button.
- Never give a destructive action the primary (filled) style. Ask for confirmation when it cannot be undone.

## Icons and labels

The maintainer prefers fewer words on screen (settled 2026-12-14).

- Secondary actions with a familiar symbol are icon buttons: edit (`Pencil`), save (`Bookmark`), past days (`CalendarDays`), host a party (`PartyPopper`), view game (`Eye`), share (`Share2`), reset (`RotateCcw`), give up (`Flag`), more (`Ellipsis`), close (`X`). Use lucide icons only, one icon per action across the whole site.
- Use a text label (with or without an icon) only for the page's primary action, or when no clear icon exists for the action (if you need more than a few seconds to think of one, it has none).
- Every icon-only button has an accessible name that says the action (`aria-label="Edit game"`, not "pencil") and a tooltip with the same words (`title`). Decorative icons next to text get `aria-hidden="true"`.
- Game and page actions on the band (past days, party, save, edit) are paper chips (`outline`, lifted). Risky round actions (give up, reset) stay quiet `ghost` icons in the round bar.

## Density

The game, or the page's main task, gets the space; chrome stays small (settled 2026-12-14).

- Page chrome (title, actions, status) fits on one row on desktop and at most two rows on a phone.
- Never give a single button its own row when it can join a neighbouring row (the title row, the tab row, the round bar).
- Show status as a compact badge or one short line next to the title, not a full-width block. A full-width alert is only for an error the player must act on. Merge notices that say the same thing; never stack two.
- Fewer buttons, each with one clear role. Merge buttons that do nearly the same thing, show an action only when it applies, and move rare actions into the "⋯" menu.
- Shorten text: drop words the context already gives ("Submit" in the editor, not "Submit for approval"; the reason goes in the tooltip or dialog).

## Touch and spacing

- Touch targets are at least 44 px on phones; keep enough space around buttons that they are easy to tell apart.
- Never leave controls flush against each other; match the gaps the site already uses (CLAUDE.md spacing rule).
- Check every layout on phone and desktop, light and dark, with `npm run shot` before shipping. Check with realistic data (a few guesses on the board, long names), not only an empty page.

## Button rows that scale

Rows used to break whenever a button was added. Build every row so that adding, hiding or renaming a button cannot break it (settled 2026-12-14; the reasoning and patterns are in `docs/agents/practices/ui-designer.md`):

- Build every button row as a wrapping row, `flex flex-wrap items-center gap-2`, whose spacing comes from the parent's `gap`. No one-off margins between controls, and no `space-x-*` on rows that wrap. A text column beside a row gets a flex basis (`flex-[1_1_18rem]`), never a bare `flex-1`, so the buttons wrap below it instead of squeezing it.
- Use only these gaps: `gap-2` between controls in a group, `gap-4` between groups, and `gap-6` or more between sections. No arbitrary values.
- All buttons in one row share one size, pairing text and icon sizes (`default` with `icon`, `sm` with `icon-sm`).
- At most one filled button per row. It comes first in a page row and last in a dialog or form footer.
- Buttons only some players see (owner, admin) go last in their group, so the shared buttons sit in the same place for everyone.
- Past 3 or 4 visible actions in a group, move the rarest ones into a labelled "⋯" menu at the end of that group. Never hide the main or frequent actions there, and never make a menu for one or two items.
- The main player action on a phone is at least 44 px tall (`size="lg"` or full width), and no page scrolls sideways at 320 px; wide tables scroll inside their own wrapper.
- Every dialog and form footer uses the `AlertDialogFooter` layout, with buttons labelled by outcome ("Delete game", "Keep game") rather than OK or Yes.
- `npm run shot` and the 320 px e2e test fail when controls overlap, sit less than 4 px apart or squeeze text to a word per line. Controls that are meant to touch (a segmented toggle) go in a `role="group"`; a control floating over a card goes in `data-overlay`.

## Sources

- NN/g, [Proximity principle in visual design](https://www.nngroup.com/articles/gestalt-proximity/)
- NN/g, [Closeness of actions and objects in GUI design](https://www.nngroup.com/articles/closeness-of-actions-and-objects-gui/)
- NN/g, [Consequential options close to benign options](https://www.nngroup.com/articles/proximity-consequential-options/)
- NN/g, [The principle of common region](https://www.nngroup.com/articles/common-region/)
- NN/g, [5 principles of visual design in UX](https://www.nngroup.com/articles/principles-visual-design/)
- Sara Soueidan, [Accessible icon buttons](https://www.sarasoueidan.com/blog/accessible-icon-buttons/)
- Apple, [Human Interface Guidelines: Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- NN/g, [Content-chrome ratio](https://www.nngroup.com/articles/content-chrome-ratio/)
- NN/g, [Indicators, validations and notifications](https://www.nngroup.com/articles/indicators-validations-notifications/)
- Apple, [Human Interface Guidelines: Buttons](https://developer.apple.com/design/human-interface-guidelines/buttons)
