# Changing the design

Start in [`tokens.css`](../tokens.css). Find the **role** you want to change, then search for its name to see which surfaces use it. Change the role once, not the individual selectors. The plugin doesn’t need a build step, theme generator or runtime settings store for these values.

## Where to edit

| Change | Starting points | Check together |
| --- | --- | --- |
| Neutral text, surfaces, interaction | `--dc-ink`, `--dc-quiet`, `--dc-canvas`, `--dc-layer`, `--dc-hover`, `--dc-selection`, `--dc-ring` | Content, menus, tooltips, selected rows, keyboard focus |
| Typography | `--dc-sans`, `--dc-code-font`, `--dc-size-*`, `--dc-weight-*`, `--dc-leading-*`, `--dc-type-*` | Ordinary UI, grouped rows, transcript `--dc-body`, document `--dc-type-document`, code |
| Shape and density | `--dc-radius`, `--dc-key-radius`, `--dc-space-*`, `--dc-control`, `--dc-touch-*` | Buttons, fields, panels and their inner corners; not just one dialog |
| Groups | `--dc-group-*`, `--dc-row-min`, `--dc-row-inset`, `--dc-row-gap`, `--dc-indent` | Settings, Things, Inbox, sign-in steps, separators and nested rows |
| Navigation | `--dc-rail-*`, `--dc-band`, `--dc-session-band`, `--dc-session-tab`, `--dc-side-tab-*`, `--dc-tree-row` | Resized and compact sidebar, Search, chat title and menu, tabs, file tree and terminal list |
| Conversation | `--dc-transcript-width`, `--dc-transcript-inset`, `--dc-transcript-tail`, `--dc-bubble-*`, `--dc-step-*` | Start, loading, active chat, image captions, inline activity and Step details |
| Composer and images | `--dc-composer-*`, `--dc-tile`, `--dc-thumbnail-size`, `--dc-thumbnail-gap` | Picker, Send and Stop, draft previews, sent grids and uploaded file mentions |
| Reading | `--dc-measure`, `--dc-size-reading`, `--dc-view-*`, `--dc-code-size` | Markdown files and documents, comments, editor host and viewer bars |
| Icons | `--dc-icon` and its optical variants | Checkmarks, chevrons, queued actions, touch targets and native high-contrast artwork |

For example, try these **independently** on the document root in developer tools, then edit the corresponding existing declarations in `tokens.css`. Don’t append a second theme or edit the generated icon files.

```css
:root {
  --dc-transcript-width: 780px;
  --dc-row-inset: 18px;
  --dc-group-hover: light-dark(#00000012, #ffffff1a);
  --dc-thumbnail-size: 4rem;
}
```

- The transcript measure excludes its two insets. `--dc-column` adds them for the transcript, dock, new chat and Steps. Document measure and pane widths are independent.
- `--dc-step-row` (32px) and `--dc-step-inset` (8px) control both live and completed inline steps. There are no guide lines. Nested details keep their larger touch targets.
- A row inset moves both content and separators. Home’s nested provider step deliberately has its own inset. Changing the group hover should not recolor a selected file or a passive Inbox badge.
- Sent image tiles should shrink and rewrap together. Draft previews have their own size but share the gap. Use a positive size and a nonnegative gap. Both are registered CSS lengths: the browser resolves `rem` and `calc()` before `attachment-sent.tsx` counts columns. JS supplies row/column indices; CSS calculates offsets and pitch. The bitmap crop is a memory limit, not a display size.

## How the pieces fit

1. [`web.tsx`](../web.tsx) imports the stylesheets in cascade order. [`tokens.css`](../tokens.css) defines shared decisions, including light/dark pairs and responsive defaults. [`base.css`](../base.css) maps them to Pi and Elanor’s semantic properties. The host still supplies status colors, access warnings, safe areas and window geometry.
2. [`controls.css`](../controls.css), [`overlays.css`](../overlays.css) and [`rows.css`](../rows.css) style reusable structures. Change common fields, action states, menu items or grouped list frames here before adding a screen-specific rule. Target the painted element, which may be a wrapper or pseudo-element. Portal content is not a descendant of its trigger.
3. Surface files own local layout and exceptions. For example, `session.css` styles messages, `composer.css` owns the editor shell and start screen, and `picker.css` owns the combined selector. `workspace.css` resolves `--dc-tab-height` against the native title row; the sidebar consumes the result. `narrow.css` follows Pi’s phone markers. Attachment rules refine the relevant message and composer markup. `rounded.css` is generated and loads last.
4. Reuse `Hint` / `HintPopup` for native tooltip triggers, `RadioChoice` for controlled picker rows, and `RailMenu` for sidebar menus. Keep refs, keyboard handling, accessible names and the native controls. Both composer paths use `Picker`; `start.tsx` recognizes separately bundled component tokens by their declared names. Add a scoped anchor in `PageAdditions` if a native surface needs a React addition, rather than adding another page-wide observer.

## Rules for extensions

- Reuse a role when **changes should travel together**. Derive optical variants from a base. Keep one-off drawing offsets, host constraints and independent type treatments local. Equal numbers alone don’t make a shared role. A control height, a glyph box and a touch target are different things.
- Use semantic selectors and CSS custom properties, not global utility classes, hard-coded JSX icon sizes or style objects for static paint. Prefer Pi data attributes; if none exist, use a stable module stem, never its build hash. Keep native fallback paths.
- Change inputs to composite tokens on `:root`. `var()` references inside a composite resolve where it is declared, **before** inheritance. Changing `--dc-size-ui` on one pane won’t recalculate an inherited `--dc-type-ui`. Override the consumed role locally instead, or define a derived value at the scope where its inputs vary.
- Desktop, coarse pointer, phone shell and narrow split pane are distinct. Keep larger targets and editable text on touch. Native media and container queries stay next to the rules they govern; `var()` can’t supply a query breakpoint. Keep forced colors, reduced motion, focus, errors and disabled states usable.

## Before merging

Run `node scripts/check-design.mjs` (Node only), then `npm run check` for the plugin checks. [`scripts/check-design.mjs`](../scripts/check-design.mjs) checks import order, token references and cycles, common literal color and font mistakes, icon props, registered thumbnail lengths and selected cross-file dependencies. It scans the source, not computed styles or selector reachability.

For a refactor, compare the same sample content before and after in light and dark, desktop, narrow split and touch. Then deliberately change one role: verify the intended consumers **and** one unrelated surface. Test keyboard focus and a portal, plus forced colors when changing contrast or icons. See the [maintenance checklist](maintenance.md) for native behavior and upgrade checks.
