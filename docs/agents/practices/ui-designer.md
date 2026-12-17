# UI designer: researched practices

Reference the `ui-designer` agent reads before every review. It collects outside best practice on spacing, button rows, layout, mobile, dark mode, dialogs and design review, turned into concrete rules for this codebase (Tailwind v4, shadcn/ui on Radix, tokens in `src/styles.css`, buttons in `src/components/ui/button.tsx`). `docs/design-guidelines.md` holds the settled project rules and wins on any conflict; this file builds on it and does not repeat it. Researched 2026-12-14; "Compact chrome and icons" added the same day after the maintainer said the pages had too many rows, too much text and too many buttons.

## The site's own scale (use these, don't invent)

- Spacing step is Tailwind's `--spacing: 0.25rem` (4 px). `gap-1` = 4 px, `gap-2` = 8, `gap-3` = 12, `gap-4` = 16, `gap-6` = 24, `gap-8` = 32.
- What `src/` already uses most: `gap-2` (controls in a row), `gap-3`/`gap-4` (groups, card contents), `space-y-2` (label to field, lines in a block), `space-y-4` (sections in a form or card). Treat these as the tokens.
- Button heights: `default` h-10 (40 px), `lg` h-11 (44 px), `sm` h-8 (32 px), `icon` 40 px, `icon-sm` 32 px. Text is `text-sm`, icons `size-4`.
- Type sizes come from Tailwind's `text-xs` 12, `text-sm` 14, `text-base` 16, `text-lg` 18, `text-xl` 20, `text-2xl` 24, `text-3xl` 30 px.
- Colours are semantic tokens with `light-dark()` values (`bg-card`, `text-muted-foreground`, `border-border`, `bg-error-bg text-error`, ...). A raw hex or a Tailwind palette colour (`text-gray-500`, `bg-white`) in a component is a finding.
- The repo has no dropdown-menu or tooltip component yet; `radix-ui` (already a dependency) ships `DropdownMenu` for an overflow menu. `Badge` (`src/components/ui/badge.tsx`) exists for compact status.

## Compact chrome and icons

The maintainer's standing complaint: rows with a single button on them, a full-width notice between buttons, too much text, too many buttons with different roles. The game must be the focus. Review every page for this first, before spacing.

**One row of chrome.** Chrome is everything that is not the content: title, actions, status, toolbars (NN/g). Count its rows above the main task on a 320-640 px phone and on desktop. Desktop: one row (title left, status badge next to it, icon actions right). Phone: at most two (title + status, then one actions row), and only if they can't share. Apple's toolbar model is the target: leading edge = title, trailing edge = a few icon actions plus a "More" menu, at most three groups, one prominent action.

- A row holding one button is a finding: move the button into the title row, the tab row or the round bar.
- A full-width `Alert` used for passive status is a finding. Status is an indicator (NN/g): passive, shown next to the thing it describes, so a `Badge` beside the title (`Draft`, `Pending`, `Rejected`) with the detail in its `title`, or one `text-sm text-muted-foreground` line under the title. Keep `Alert` for errors and for blockers the player must act on, and say what to do in one sentence. Two notices saying overlapping things are one notice.
- Labels are a last resort (Refactoring UI): "0 entries" not "Entries: 0", "Draft" not "Status: draft".
- Prefer whitespace and surface steps over borders and boxes; a box per button adds chrome (Refactoring UI, Apple: toolbar symbols without borders).

**Icons instead of text.** Apple and Material both prefer symbols over text in toolbars when space is short; NN/g warns most icons are ambiguous without a label. Reconcile them this way:

- Icon-only for secondary actions with a familiar, conventional symbol: edit, save/bookmark, share, close, reset, calendar/past days, view, more. Use the site's set in `docs/design-guidelines.md` ("Icons and labels"); one icon per meaning across the site, lucide only.
- Text (icon + text, or text) for the one primary action per view (Guess, Save, Submit, Approve) and for any action whose icon you can't name in five seconds (NN/g's 5-second rule). Keep that text to one or two words.
- Every icon-only button: `aria-label` with the action, the same words in `title` (native `title` tooltips are exempt from WCAG 1.4.13; a custom Radix tooltip must be dismissible with Esc, hoverable and persistent), `size="icon"` on phones for 40-44 px targets, paper chips (`outline`) for title actions on the band, quiet `ghost` for risky round actions.
- Don't put a text button and an icon button flush in one group: they read as one control (Apple). Separate them with `gap-4` or put the text button at the edge.

**Fewer buttons.** Before adding a button, try in order: (1) don't show it when it doesn't apply (Submit only when submittable, Unpublish only when published); (2) merge it with a button that does nearly the same (one "Review" menu instead of See changes + Approve + Reject); (3) make it contextual, next to its object (Reset in the round bar, not the page head); (4) move it into the "⋯" menu if it is rare (Material: more than 3 icon actions on compact screens, 4 on wide, go to overflow; NN/g: never hide frequent actions, never a menu for one or two items, label the menu specifically, e.g. "Game actions").

**Density without small targets.** Compact means fewer rows and fewer words, not smaller hit areas. Icon buttons stay 40 px (`icon`) on phones, 32 px (`icon-sm`) only on desktop bars or admin tables, with `gap-2`. Reclaim space from padding, margins between chrome rows (`mb-6` page heads become `mb-3`/`mb-4`), duplicate notices and long labels first.

Review check: "How many rows of chrome sit above the game on a phone, and could any row merge into another?" More than two is a High finding.

## Spacing

- Pick every gap from the scale above. An arbitrary value (`gap-[7px]`, `mt-[13px]`) is a finding.
- Space inside a group is smaller than space between groups (internal ≤ external). Two values on the scale should differ by at least ~25% to read as different, so step at least one notch: controls `gap-2`, groups `gap-4`, sections `gap-6`/`space-y-6` or more.
- Label to its field: `space-y-1.5` or `space-y-2`. Field to the next field: `space-y-4`. A label must sit closer to its own field than to the field above.
- More space above a heading than below it, so the heading belongs to what follows.
- The parent owns the spacing between its children: use `flex ... gap-*` or `space-y-*` on the container, never `mt-*`/`ml-*` on one child to push it off a neighbour. One-off margins drift as soon as a sibling is added or hidden.
- Use `gap-*`, not `space-x-*`, on any row that can wrap or that renders hidden children: Tailwind's own docs say `space-*` is not designed for wrapping layouts or custom order. `space-y-*` is fine for a plain vertical stack.
- Padding counts toward the tap target; margin does not.
- When unsure, start with too much space and take it away.

## Layout primitives (Every Layout, in Tailwind)

- **Stack** (vertical rhythm): `flex flex-col gap-4` or `space-y-4`. To pin the last item to the bottom of a card, give the item before it `mb-auto` (or the last one `mt-auto`) inside a `flex flex-col h-full`.
- **Cluster** (row of controls of varying width that wraps): `flex flex-wrap items-center gap-2`. Add `justify-center` for centred page headers, `justify-end` for form footers. Every button row is a Cluster unless there's a reason not to be.
- **Split row** (start group + end group, e.g. title actions left, utilities right): `flex flex-wrap items-center justify-between gap-2`, each side its own Cluster. When it wraps, the end group drops below and stays together.
- **Switcher** (2-4 equal items side by side that stack under a width): `grid gap-2 sm:grid-cols-2` or `flex flex-col sm:flex-row`. Use for paired choices like "Keep" / "Delete", never for more than 4 items.
- **Grid of cards** (gallery): `grid gap-4 grid-cols-[repeat(auto-fill,minmax(16rem,1fr))]` or fixed breakpoints `sm:grid-cols-2 lg:grid-cols-3`; same gap both ways, equal card heights (`h-full` on the card), actions at the card's bottom edge via `mt-auto`.

## Button rows that scale

The rows break when a button is added because they are built as a fixed `flex` line with hand-placed margins. Build every row so that adding, hiding or renaming a button cannot break it:

1. **Split by purpose first.** Before adding a button, name the group it belongs to (round actions, game actions, owner/admin tools, utilities, risky). Each group is its own Cluster. Never append a button to the end of whatever row happens to be nearby.
2. **One row = Cluster.** `<div className="flex flex-wrap items-center gap-2">`. Groups side by side: an outer `flex flex-wrap items-center gap-x-4 gap-y-2` (larger gap between groups than inside them). On phones the row wraps whole buttons; it never squeezes labels (`whitespace-nowrap` is already in `buttonVariants`) and never scrolls sideways.
3. **Same size and variant inside a row.** All buttons in one row share one `size` (`default`, or `sm` for dense admin tables) and the same height; text buttons and icon buttons in the same row use the matching pair (`default` with `icon`, `sm` with `icon-sm`). Mixed heights in one row are a finding.
4. **At most one filled button per row** (`variant="default"`), placed first (start) in a page row or last (end) in a dialog/form footer. Everything else `outline`, `ghost` or `link`. A second filled button means the hierarchy is wrong.
5. **Risky actions live in their own group**, at the far end, `variant="outline"` or `ghost` with `text-destructive`, separated by at least `gap-4` or `ml-auto`; filled `destructive` only inside its confirmation dialog.
6. **Stable positions by role.** Render role-only buttons (owner, admin) as the last items of their group, or as their own trailing group, so guests and admins see the shared buttons in the same place. Hide with conditional rendering, not `invisible` placeholders, and rely on `gap` (not margins) so nothing leaves a hole.
7. **Budget: 3 visible icon actions per bar on a phone, 4 on desktop, plus at most one text action.** Past that, move the rarest secondary actions into an overflow menu: a Radix `DropdownMenu` behind an `icon` button with a `⋯` (`Ellipsis`) icon, a specific `aria-label` ("Game actions") and matching `title`, placed last in the group it extends. Never hide the main action or a frequent one; don't make a menu for one or two items; never put a destructive item first in a menu.
8. **On desktop, show more; on phones, the same actions.** If a group needs to collapse on phones, render the same actions in the menu at `sm:hidden` and inline at `hidden sm:flex`. The functionality never differs by screen size.
9. **Test the worst case:** the admin's full button set, longest labels, at 320 px. If one more button would wrap into a mess, fix the structure now.

Default footer pattern already in `AlertDialogFooter`: `flex flex-col-reverse gap-2 sm:flex-row sm:justify-end` (primary last on desktop, first/top on phones). Reuse it for any form or dialog footer.

## Alignment, hierarchy, type, density

- Every block on a page shares one left edge (or one centre line for the centred game header). Check that cards, tables, tabs and button rows start at the same x; a 2-8 px offset is a finding.
- Items in a row: `items-center` for controls, `items-baseline` for mixed text sizes on one line. Icons in buttons are centred by `buttonVariants`; custom icon wrappers must not add padding.
- Rank with colour and weight before size: secondary text `text-muted-foreground`, not smaller-and-smaller sizes. Two weights (`font-normal`, `font-medium`/`font-semibold`) cover nearly everything; Fredoka has 400, 500 and 600 (`font-bold` is 600); never ask for 700.
- Text blocks max ~65 characters per line (`max-w-prose` or `max-w-xl`). Line height ~1.5 for body.
- Hover changes colour only (5-10% lightness); it never changes size, border width or layout.
- Every control has visible default, hover, focus-visible, active and disabled states; the global `:focus-visible` outline must not be removed.
- Density: player pages keep roomy targets (`default`/`icon` size, `gap-2`+) but few rows and few words (see "Compact chrome and icons"); admin tables may use `sm` buttons and `gap-1.5`, but never below 24 px targets with 24 px clear spacing.
- Indent only to show subordination; aligned things read as related.

## Mobile

- Target size: WCAG 2.2 SC 2.5.8 (AA) is 24 × 24 CSS px, or enough spacing that a 24 px circle on each target doesn't touch the next. That is the floor, not the goal. Aim for 44 × 44 (WCAG 2.5.5 AAA, Apple 44 pt; Material says 48 dp) for player-facing buttons on phones. Note `default` buttons are 40 px tall; a lone primary action on a phone page is better `lg` (44 px) or full-width.
- Icon-only `icon-sm` (32 px) buttons need at least `gap-2` between them; never two `icon-sm` targets flush.
- No horizontal scroll at 320 px. Common causes: `flex` rows without `flex-wrap`, fixed `w-*` wider than ~288 px, `whitespace-nowrap` long names, wide tables. Fix tables with `overflow-x-auto` on a wrapper (the table scrolls, not the page), long names with `min-w-0 truncate` or `break-words`.
- Put frequent actions within thumb reach (lower and middle of the screen); rare and risky ones can sit high or in a menu.
- Sticky bars: at most one, small (one row, ~56-64 px), for a frequent action only, never covering content (add matching bottom padding to the page); respect `env(safe-area-inset-bottom)`.
- With 4 or fewer top-level links, show them; hidden navigation is used far less (NN/g).
- The main task starts on the first phone screen (design-guidelines). On a 640 px tall phone, measure it.

## Dark mode

- Never pure black background; the site's dark `--background` #141c1b with lighter `--card` #1b2624 is right. Higher surfaces get lighter, not shadowed: shadows barely read in dark, so separate with the surface step or `border-border`.
- Text contrast in both themes: 4.5:1 body, 3:1 for text ≥ 24 px (or ≥ 18.66 px bold). Control boundaries, focus rings, icons that carry meaning and selected states: 3:1 against what's next to them (WCAG 1.4.11). Disabled controls are exempt but must still look disabled.
- Saturated colours glow and blur on dark surfaces; the dark tokens are already desaturated (e.g. `--destructive` #f87171). Use them, never a light-theme hex.
- Images with opaque white backgrounds look like holes in dark mode; check entry images and any SVG with a baked-in fill.
- Check every screenshot in both themes; a colour that works only in one theme is a hard-coded colour.

## Forms and dialogs

- Labels above fields, full width on phones (Baymard). Placeholder is never the label. Help text under the field in `text-sm text-muted-foreground`; error text under the field in `text-error`, tied with `aria-describedby`.
- Button labels name the outcome: "Delete game", "Keep game", "Save changes", not "OK" / "Yes". Avoid "Are you sure?" alone; say what will be lost.
- Dialog footer order on this site: Cancel then the action, action at the end on desktop, as `AlertDialogFooter` does. Same order in every dialog; consistency beats any one choice.
- Confirm only irreversible or costly actions (delete, give up, reset); routine confirmations teach players to click through. Prefer undo where it's cheap.
- The confirm button in a destructive dialog is `variant="destructive"`; it is not focused by default. For very costly actions (delete a game with players), a typed confirmation is acceptable, rarely.
- Use `AlertDialog` for confirmations, `Dialog` for tasks. An `X` close button closes without losing work or is backed by an explicit Cancel; never ambiguous.
- Dialog content on phones: full width minus `mx-4`, body scrolls inside the dialog, footer stays visible.

## How good review agents work (borrowed)

- From OneRedOak's design-review agent: look at the live page before the code; walk the main flow, then responsiveness (desktop 1440, tablet 768, phone 375; here also 320), then visual polish, accessibility, robustness (overflow, empty, loading, error), then code health (tokens, reused components). Grade findings Blocker / High / Medium / Nit. Describe the problem and its effect on the player; give the fix in this repo's classes. Start with what works.
- From wshobson's ui-visual-validator: assume the change failed until the screenshot proves it worked; describe what you see before judging; judge from pixels, not from the code's intent; actively hunt for failure; "different" is not "correct"; check edge cases and error states.
- Measure, don't eyeball, when a finding depends on a number: count px in the screenshot against the scale, compare edges between blocks.

## Screenshot review checklist

Shoot `--sizes 320x640,phone,desktop`, light and dark, as guest and as the role with the most buttons. Then, per page:

1. **Nothing broken:** no `PROBLEM` line, no sideways scroll, nothing clipped, overlapping or cut at 320 px.
2. **New control:** in the right purpose group, same size/variant as neighbours, `gap-*` from the scale, row wraps cleanly; one more button would not break it; group in the same place for every role.
3. **Spacing:** no two controls touching; same kind of gap equal across the page; inner gaps smaller than outer gaps.
4. **Alignment:** shared left edge or centre line; row items vertically centred; long names truncate or wrap without pushing neighbours.
5. **Chrome and hierarchy:** at most one chrome row above the main task on desktop and two on a phone; no single-button rows; status as a badge, not a block; secondary actions as icons; one main task dominates; ≤ 2 filled buttons in view; ≤ 3 type sizes; muted things are muted.
6. **Risky actions:** apart, not filled, confirmed when irreversible.
7. **Targets:** ≥ 24 px everywhere with spacing, ≥ 44 px for main player actions on phones.
8. **Themes:** both readable, borders and focus rings visible in dark, no white image boxes.
9. **States:** empty, loading, error, disabled, many items, long text.

Page-specific:

- **Play (game board):** guess input and board on the first phone screen; column titles (small quiet labels) align with tile columns; tiles keep equal size and gaps when a long entry name wraps; feedback tiles read in both themes (`correct` green and `incorrect` red with white text, `partial` yellow with ink text, each with its own lift) and colour is not the only signal; the result/share area doesn't jump the layout.
- **Gallery (cards):** equal card heights per row, equal gaps both ways, titles truncate or clamp consistently, card actions at the same position on every card, 1 column at 320 px without overflow.
- **Editor (tabs):** tab list fits or wraps/scrolls inside itself at 320 px; the active tab is clear in both themes (3:1); each tab's save/cancel row is in the same place on every tab; form fields share one width and label style.
- **Admin tables:** table scrolls inside a wrapper, not the page; row actions are one consistent `sm` Cluster per row in the last column; destructive row actions are quiet and confirmed; headers align with cell content (numbers right-aligned).
- **Dialogs:** open them (`--click`); footer order and stacking match `AlertDialogFooter`; title, body and footer gaps from the scale; fits a 320 × 640 screen with the footer visible.

## Sources

- NN/g, [Icon usability](https://www.nngroup.com/articles/icon-usability/) and [Yes, icons need text labels](https://www.nngroup.com/videos/icon-text-labels/)
- NN/g, [Content-chrome ratio](https://www.nngroup.com/articles/content-chrome-ratio/)
- NN/g, [Indicators, validations and notifications](https://www.nngroup.com/articles/indicators-validations-notifications/)
- Apple, [Human Interface Guidelines: Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- Material 3 top app bar usage (via SAP Fiori for Android), [Top app bar](https://www.sap.com/design-system/fiori-design-android/v26-4/components/m3-standard-components/top-app-bar/usage)
- GitHub Primer, [Progressive disclosure](https://primer.style/product/ui-patterns/progressive-disclosure)
- Refactoring UI, [Labels are a last resort](https://www.refactoringui.com/previews/labels-are-a-last-resort) and [7 practical tips for cheating at design](https://medium.com/refactoring-ui/40c736799886)
- W3C WAI, [Understanding SC 1.4.13 Content on Hover or Focus](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus)
- W3C WAI, [Understanding SC 2.5.8 Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)
- W3C WAI, [Understanding SC 1.4.11 Non-text Contrast](https://www.w3.org/WAI/WCAG21/Understanding/non-text-contrast.html)
- Smashing Magazine, [Getting to the bottom of minimum WCAG-conformant interactive element size](https://smashingmagazine.com/2024/07/getting-bottom-minimum-wcag-conformant-interactive-element-size/)
- Smashing Magazine, [The thumb zone: designing for mobile users](https://www.smashingmagazine.com/2016/09/the-thumb-zone-designing-for-mobile-users/)
- Smashing Magazine, [How to decide which PWA elements should stick](https://www.smashingmagazine.com/2020/01/mobile-pwa-sticky-bars-elements/)
- Apple, [Human Interface Guidelines: Layout](https://developer.apple.com/design/human-interface-guidelines/layout.md)
- Every Layout, [The Stack](https://every-layout.dev/layouts/stack/) and [The Switcher](https://every-layout.dev/layouts/switcher/)
- Go Make Things, [The cluster layout with modern CSS](https://gomakethings.com/the-cluster-layout-with-modern-css/)
- Tailwind CSS docs, [space](https://tailwindcss.com/docs/space) and [gap](https://tailwindcss.com/docs/gap)
- Cieden, [Spacing best practices (8pt grid, internal ≤ external)](https://cieden.com/book/sub-atomic/spacing/spacing-best-practices)
- Refactoring UI (Wathan, Schoger) notes, [rjseymour66 summary](https://rjseymour66.github.io/webdev/refactoring-ui/)
- Brad Frost, [Revisiting the priority pattern](https://bradfrost.com/blog/post/revisiting-the-priority-pattern/)
- NN/g, [Designing effective contextual menus: 10 guidelines](https://www.nngroup.com/articles/contextual-menus-guidelines/)
- NN/g, [Hamburger menus and hidden navigation hurt UX metrics](https://www.nngroup.com/articles/hamburger-menus/)
- NN/g, [OK-Cancel or Cancel-OK?](https://www.nngroup.com/articles/ok-cancel-or-cancel-ok/)
- NN/g, [Confirmation dialogs can prevent user errors](https://www.nngroup.com/articles/confirmation-dialog/)
- NN/g, [Cancel vs Close](https://www.nngroup.com/articles/cancel-vs-close/)
- NN/g, [Dark mode: how users think about it and issues to avoid](https://www.nngroup.com/articles/dark-mode-users-issues/)
- Google Design, [Material Design dark theme](https://design.google/library/material-design-dark-theme)
- Baymard, [Mobile form usability: place labels above the field](https://baymard.com/blog/mobile-form-usability-label-position)
- shadcn/ui, [Alert Dialog](https://ui.shadcn.com/docs/components/radix/alert-dialog)
- OneRedOak, [claude-code-workflows design-review agent](https://raw.githubusercontent.com/OneRedOak/claude-code-workflows/main/design-review/design-review-agent.md)
- wshobson, [ui-visual-validator agent (npm mirror)](https://cdn.jsdelivr.net/npm/rstack-agents@2.3.1/plugins/quality-testing/accessibility-compliance/agents/ui-visual-validator.md)

## Paper cut and Night band (settled 2026-12-17)

The maintainer picked the "Paper cut" look with the "Night band" dark theme and red wrong tiles; the spec is `docs/design-system.md` and every page was mocked up on the design canvas (https://claude.ai/artifact/XHa9QqNn9dSjSrmHHZbswS). When reviewing:

- The band is the signature: yellow by day, indigo by night, torn at the bottom. Check it joins the header with no cream gap, spans the full width without sideways scroll, and tears once (on the title, or on the header when the page has no title).
- Inside the band tokens switch (`foreground`, `muted-foreground`, `card`, `lift`, `primary`), so links and buttons there must still reach 4.5:1 on yellow and on indigo. Blue `#2f5fd0` text on yellow fails; the band's own `primary` is darker by day and yellow by night.
- Depth is a solid lift edge, never a border plus blur. Nested lifted things (a lifted card full of lifted cards) look busy: lift the inner ones only.
- The look is playful but the rules stay: one filled button per row, quiet risky actions, the game as the focus.
