# Maintaining Codex UI

The plugin targets Pi Roam 1.10.0. It uses public tokens and contribution points where available. Some selectors depend on the structure of Pi and Elanor components, so check them when upgrading either package.

## Local checks

For style changes, start with the [design system](design-system.md) and `node scripts/check-design.mjs`. This source check needs only Node.

With the Pi Roam 1.10.0 development package available, run `npm install --ignore-scripts` and `npm run check` using a Node version supported by Pi Roam. The plugin check runs TypeScript, Biome and `pi-roam plugin check .`. The plugin ID contains a hyphen, which can produce a tool naming warning. This web plugin registers no tools.

To work on a local copy, give **Add plugin** the absolute path of the checkout instead of the Git source. Do not enable both copies. Use **Apply** to load changes, after reviewing all pending plugins.

## Sidebar

The desktop sidebar uses `CodingRailSections` and `CodingRailRows`. It defaults to 296px, with 30px rows and a 24px indent. A width you set with Pi's splitter still wins. Pinned sessions stay first, followed by projects and standalone sessions. Open folders show five sessions and a Show more control; activity, unread and selected rows stay visible. The project compose action links to Coding’s `~new` route. In compact mode the same palette and profile menu sit in a 48px column next to the divider. Pi still owns the expand, search, inbox and settings controls, row menus, pinning, folders, archive, selection and phone drawer. Inline actions use icon contrast rather than a second hover fill. On a Pi upgrade, check `sidebar.tsx` and `sidebar.css` against the coding rail’s data markers.

`workspace.css` resolves `--dc-tab-height` for both the split layout and the desktop app. The sidebar uses it for the brand row, Search, and the compact expand control. Check the centres against Chat and Add with and without `data-row-free`, including both positions of `data-title-row`. When the shell reserves the space above the sidebar, keep the brand row below its window controls.

## Desktop title bar

Keep Collapse beside the Pi menu inside the expanded sidebar, never in a `TitleBarItem`. The compact rail keeps its native Expand control. `chrome.tsx` omits `CodingScreenTitle` only for desktop sessions: collapsing the sidebar must not repeat the chat title in the window bar. Keep the built-in title for phone navigation and other destinations. Check focus in both directions, and keep the real Search button so it captures the active pane on pointer-down.

`chat-header.tsx` enhances the desktop coding app’s permanent `transcript` tab, not a phone strip, embedded session or file. The name and project come from `useLocate` for the frame’s validated session ID. Keep Pi’s tab button for selection, dragging, right-click and keyboard switching; only a click on the selected tab or its separate menu button opens the session menu.

`commandsAt(tab)` must find the `app ${CodingApp}` view scope (`plugins/things/page-view.tsx`), not the focused file, page or overlay. While the menu masks the walk, follow that scope’s current handlers with `useCommandsVersion`. Check command IDs and availability in coding’s `SessionPinCommands`, sessions’ `SessionPlaceCommandsView` and things’ `TargetCommandsView` when updating Pi. Route picks through `runCommand`: Rename, Archive and Delete return native pages; never implement them as direct writes. Test with simulated commands, including permission loss, a missing link base, and navigation while open.

`chrome.tsx` passes Pi’s title, page actions and drag regions through `TitleBarView`. The avatar menu opens `MeModalRoute`. The desktop sidebar supplies a portal target above its account row for Pi’s own Plugins link and connection output. Keep the connection live region mounted while connected, with no visible row. Test both rail widths and a page without a sidebar, where the indicators return to the bar. The phone bar keeps its original account slot because it can contain more than the profile.

Routine plugin changes and available updates use `--dc-quiet`. Check the full and counted `PluginsChip` plus the changed `StateWord` in both the list and detail. Restart, missing installs, policy failures and connection problems retain Pi’s warning or error colors.

## Rounded icons

The Rounded set is drawn on a 24-unit grid with a 1.6 stroke and a 16px base size. Its variants keep Pi's existing SVG controls, hit targets, colors, focus states and accessible labels. `rounded.css` masks recognized single-path Elanor symbols, Pi’s three layer states and its Share glyph with `rounded.svg`, a single local sprite bundled by Pi. No icon font, external service or per-render DOM scan. Unknown shapes, print and forced colors use native artwork. After an Elanor update, regenerate the sprite and stylesheet with `node scripts/rounded.mjs /path/to/@earendil-works/elanor-icons-react/dist` from this folder. The generator is never run by Pi.

Compare the actual masks at 13–24px with the drawings enlarged. Check stroke weight, open counters and optical centres, not just SVG dimensions. Keep strokes inside their 24-unit cells. The two arrows in `published-with-changes` indicate pending changes, not success. Preserve confirmation and selection checks elsewhere.

Check `rail-things-icons.tsx` and `share-glyph.tsx` after a Pi upgrade. The native rail and command palette use one, two or three layers; the desktop trigger and menu select the same drawings via `data-dc-layers`. Keep the Share mask square inside Pi’s slightly taller slot. Test both image viewers and the attachment remove button with a coarse pointer; their glyph size is independent of their touch targets.

## Model and effort picker

`picker.tsx` and `picker.css` serve both composer paths. The session footer uses Pi's `ComposerFooterView` token. It recognizes 1.10's `FooterPicker` props, keeps the native control for read-only, loading and account setup, and uses the host's popover and choices for live sessions. Pi supplies a reasoning flag rather than per-model levels, so reasoning models expose the same levels as Pi's own picker. For new sessions `start.tsx` uses `TranscriptColumn` to recognize the start composer's footer and pass the same choice and setter to the combined picker. The native footer remains when loading, no models are available, a configured model is gone, or Pi's structure is unfamiliar. The native composer still handles drafting, attachments, location, authentication and creation.

An existing session can reference a model no longer in the catalog. Keep its saved effort available. Only hide effort for a known non-reasoning model. The new-session path deliberately keeps the native picker for unavailable models so its warning stays visible.

## Controls and project creation

Everyday controls (Balanced) use 32px desktop controls, 10px corners, light and dark surfaces, and roomier touch rows. `controls.css`, `overlays.css` and `search.css` style Pi's own Elanor controls, menus, settings sheets and command palette. `hint.tsx` uses Elanor's native tooltip portal for the plugin’s own buttons and links. Keep the `tooltip-module_popup__` fallback in sync after upgrades: the painted element does not always have a tooltip role. Check actual hover surfaces, including icon button pseudo-elements, as well as hit targets and keyboard focus. `project.css` styles the native New Project step. For English desktop sheets `project.tsx` labels the Make action “Create project” and adds Cancel via Pi’s own close button; form data, disabled state, errors, privacy and submission stay with Pi. `page-additions.tsx` shares one scoped mount observer between this, active tab strips, queue labels and activity lines.

Style the Search wrapper, not just its input. Keep the invalid border and focus colors on standalone fields and multiline editors. Check touch targets with edge taps: the height of a settings row does not extend to the button inside it.

Back navigation has two forms: session Settings, Models, Share and Inbox use buttons; workspace Settings and Plugins use anchors. `controls.css` targets both with the same 13px label. Check long names, RTL, keyboard focus, and the 44px narrow target without restyling links in prose.

## Attachments

`attachment-drafts.tsx` runs inside Elanor’s shared `Composer.Root`, via `InlineChoice`. It observes the local file picker, paste and drop without taking over any event. A preview requires a matching batch of new upload chips in order (Pi 1.10 skips files over 25 MiB). `uploads.ts` replaces each landed chip in place with a fresh file mention. Keep this check in sync with Pi’s upload naming. The remove control uses the live chip ID and Elanor's one-unit chip range, not a filename or a DOM deletion. Preview URLs live only while the tile is mounted. A restored draft without the original browser file uses ordinary chips. Keep upload progress, failures, selection and permission warnings visible.

`attachment-messages.css` covers native image grids and the more common uploaded file mentions. For the latter, `attachment-sent.tsx` uses the session footer’s `SessionLocation` to scope a conversation Read hold. Only visible or nearby own rows qualify. Match both the row key and its scroll anchor: `e:N` / `entry:N` for a committed entry, `q:N` / `q:N` for a pending input. `attachment-source.ts` reads a single entry or takes a snapshot of `view.docs["pi.inbox"]` for the exact follow-up or steer. These IDs are separate: when a queue row leaves, abort its reads and let the new committed row load independently.

Check the author and every file mention in order. Pi 1.10’s `shownEntry` and `shownQueued` leave an `emptied.type` marker in each expansion slot. Use the exact image slots with `AgentConversation.image`; never probe offsets, match by filename alone or fetch paths from message text. A small crop decorates the original quick-look button. The preview is the image in the message; opening the file still follows Pi's normal access checks. Missing images, unknown layouts, warnings and truncated messages keep their chips.

Test an image-only message, repeated filenames, Edit and Cancel during a queued image read, a queued-to-committed transition, paste, both drop targets, Remove then Undo, a failed upload, a long caption, narrow panes and a switch of conversation. Check `attachment-drop.css` with file and mention drags: Pi owns the distinction, wording and drop handling.

## Transcript

`data-transcript-user` with `data-align="start"` covers messages from people, agents, subagents and plugins, not ordinary assistant answers. Keep Pi’s sender label, optional Open button, outcome and Show more controls intact. Test a long sender and a collapsed Markdown report with code.

Pi 1.10’s `QueuedRow` puts one localized note on the last message of each run by sender and mode. `queue-labels.ts` reads those notes backwards across adjacent `q:` rows in each list. Only recognized statuses get a label above the bubble; keep upload, send and unknown notes native. Test mixed modes, removal of the last item, split conversations and a language switch. Compare the visible pencil and cross in `controls.css`, not their different SVG boxes.

Pi’s live and loading lists scope the column’s container name to their CSS module. Query the nearest inline-size container, not the plugin’s named start column. Check both sides of 560px and compare `data-transcript-handed` with the same pending message after the list loads.

`session.css` adds 40px to Pi’s existing dock reservation only when a composer is present. Keep that space in the scrolling content so the last reply clears the composer without shrinking the viewport. The history spinner uses the native loading row and disabled gap button; verify the row height, accessible text and Retry action when upgrading Pi.

`activity.css` hides icons and Cancel only on compaction markers. Keep the same marker mounted through completion so Pi announces the change and opens the summary where available.

`Message.Quote` uses `data-transcript-quoted`, not the Markdown renderer. Its compact reference and Pi’s message disclosure stay native. Check both renderers plus file and document blockquotes when changing `--dc-quote-rule`.

## Requests and access

`requests.css` styles Pi’s live request cards, committed reply cards, Review sheets and Inbox details. Review is portalled, so match the request heading inside the sheet rather than assuming the transcript is an ancestor. Preserve hidden and inert forms during rechecks, the current recipient, electorate, expiry, warnings and outcome. Test with sample data and inert permissions, never a live grant.

`rows.css` reserves space for actions inside the shared `ValueRow` end slot. Test narrow rows with a long description, multiple actions, translated labels and keyboard focus. Keep regular pickers and inputs on their original grid. The access popup uses this same row for Take back. Verify the dock counter and the two-icon rail mark independently.

`extensions.css` styles MCP’s Text and Chip status variants without matching the not-loaded Notice. The empty tool list is an unmarked paragraph directly in the sheet rows or first in the file-server stack. Check both forms, the settings list and long server names at narrow pane widths.

## Activity

`live-work.tsx` mounts beside each native activity button. The same disclosure survives the change from live heading to completed summary. A committed `data-scroll-anchor="run:…"` names a step in the run; `data-row-key` does **not**. Before commit, use the first observed ticker value and reconcile once the row gains its durable anchor. The first line of the displayed thought supplies a title only, never an identifier. Keep native behavior if the host, conversation, button or renderer cannot be resolved.

`inspector.tsx` hosts the public `SessionParts` entry for `StepsPane` only on expansion or inspection. Pi owns its shared conversation model, permissions, status, formatting, output, diagnostics and nested tools. Page portals do not inherit a session’s opener: the side entry’s commands register it by frame, while each transcript supplies its own conversation (including subagents). A step opens one **Step details** tab per area, or a native sheet on a phone. Each selection remounts the native view with that step open. Existing Pi Steps links still work.

On Pi upgrades, compare the row anchors in `rows.ts` and `list/plain-list.tsx`, ticker values in `rows/activity-row.tsx`, and the direct Timeline header, panel and `data-open` markers in `stand-ins/timeline.tsx` and `steps-view.tsx`. Only top-level triggers change semantics. Inline step wrappers have no box for the native pane’s `scrollIntoView`; the transcript keeps its own scrolling and a one-shot correction for its end pin. Check opening a long group at the bottom and in older history, two open groups, a streaming commit, keyboard focus, failed and cancelled calls, long output, Copy, nested disclosure, switching steps, malformed routes, split areas and phone Back. Preview with synthetic fixtures only.

## Standalone tools

Completed standalone tools use Pi’s own FileCard text and press targets, styled as summary lines in `activity.css`. Only known English action labels move before the title. The native Open button uses the same Rounded chevron as a run, via `--dc-chevron-position` from the icon generator. Keep the title, description and Open action selectors in sync with Elanor’s FileCard after upgrades. No tool registrations or stored transcript entries are changed.

## Workspace

Quiet workspace: `workspace.css` keeps Pi's title-row clearances and drag regions, with a 46px session band and 28px tabs where the desktop host allows, leaving the standard 40px viewer toolbars alone. Desktop side groups without `transcript` share the strip up to 238px per tab. Keep the native list wide enough to measure overflow and the drop marker between tabs. `reveal-tab.tsx` pans just the native strip on activation or resize. Check a clipped last tab, repeated resizes in both directions, manual scroll, and RTL. `tool-panes.css` sets 30px desktop file rows and a 13px numbered code viewer. The terminal keeps Pi's palette, cell measurements, keyboard handling and saved list width. The plugin never reads file contents or terminal output to render these surfaces.

Code review threads use a FileCard for the first comment and a separate header on each reply. `tool-panes.css` matches both inside `data-vcs-thread` only. Below 26rem, check a long path, the author’s four actions, draft and resolved labels, and the order of the separator, comments and disclosure. Use simulated reviews, never real comments.

## Settings and extensions

`sign-in.css` targets Auth’s shared `AttemptSteps`, used by both `SignInForm` (providers, Radius, MCP) and `SignInPress` (Home and Radius). The working status joins the group only when its last row opens the browser. Keep numbers for multi-step flows, including device codes. Only the form’s direct action row moves to the end: a secret’s Cancel stays in the form, and Home owns its own Cancel. Check long method names, empty progress, fallback paste, error/retry, signed-in focus and blocked states with simulated attempts. Never contact a provider or use real credentials for layout checks.

`project.css` covers both `data-things-make-step` and `data-things-make-group`. The native name button sizes its SVG to a line height, which distorts a mask. Keep the pencil square and centre it on the first line; the project field centres its smaller icon inside the control. Check both display and edit modes.

Grouped settings: `rows.css` styles shared lists and headings; `settings.css` styles Pi’s navigation, keyboard shortcuts and editable values; `extensions.css` covers provider controls, model lists and plugin management. Desktop rows have a 36px minimum, with 14px group corners, room for descriptions and larger targets on narrow or touch layouts. Short location and status lines sit to the right of the title in `places.css`, stacking in very narrow panes. Inline values are right-aligned with a focus underline. Search boxes and standalone forms keep their field styling. The native `RowList` has no public marker on every instance. `rows.css` matches the Chord module prefix and the `_rows_list` suffix, without pinning the build hash. Re-check this and `_rows_row` after a Pi upgrade. The same 14px inset and subtle line are used between rows; empty lists are not painted. `row-marks.svg` distinguishes choices from navigation, with native icons in forced colors. In command search, page and folder buttons become breadcrumbs; Pi still handles presses and Backspace. These are styles only. Pi handles all form fields, authentication, access checks, warnings, confirmation dialogs and plugin changes.

## Projects and sharing

Grouped projects and sharing: `places.css` reuses the 36px row minimum and 14px corners in `rows.css`. Nested things step in 24px. Roles and access origins wrap, and the native list still scrolls. `inbox.css` styles the Waiting and History tabs, request groups and details. Both pages retain Pi’s split panes and drawers. Pi still owns selection, eligibility, grants, move and privacy notices, request outcomes and Undo; these styles don’t read user data or invoke any actions.

## Documents and viewers

Quiet documents, media and widgets: `documents.css` gives rendered documents and Markdown files a centered 680px reading measure with 15px type. It styles Pi's comment panels and passes code typography into the native editor through inherited tokens. `viewers.css` aligns document and widget controls with the 40px workspace band, uses up to 24px of inset and centers loaded pictures and players. These are CSS changes only. Pi keeps the source markers, collaborative editing, permission checks, draft delivery, file access and version controls. Widget, HTML and PDF frames, media playback and their contents are not modified.

## Phone and narrow windows

Balanced phone and narrow windows: `narrow.css` follows Pi's phone, drawer and flat tab strip markers, not the width of a desktop pane. The standalone header centers the project name, separator and session title on the same line. Rows and the tab strip use a 44px target, nested items step in 24px, and the transcript keeps its 16px inset. Send and Stop keep a 36px circle within a 44px hit area, with 8px between the picker and that area. Pi still owns the drawer gestures, safe areas, keyboard behavior, tab scrolling, pending state and menus. No navigation or editor replacement.

## Checks after an upgrade

Use sample data in both themes. Check the following with a mouse and keyboard on desktop and with touch in a narrow viewport:

- Open a project with more than five sessions, rename one, and collapse and restore the rail. Check that only the row highlights on hover.
- Open the picker during a draft and during a run. Try long provider names and folder suggestions. Check that Escape dismisses the popup, not the conversation.
- Check pending notes, completed and failed tools, Copy and Step details. Confirm that hovering a summary does not trap wheel scrolling.
- Test a settings dropdown, an invalid field, an empty list, a long description and the read-only version of a form. Verify the focus ring and disabled states.
- Switch to a clipped tab and back. Check files, terminal sizing, document reflow, comments and the source editor. Check high contrast with native icons.

## Model preferences

The optional `destiner.codex-ui.model-preferences` web registry (v1, `contract.web.ts`) accepts model labels and favorites. Both pickers match the provider's built-in name and physical model ID, not the editable account name. With favorites available, an empty search shows them and the current selection; typing searches the entire catalog. With no matching favorites the full catalog remains visible. No provider keys or selection handlers are passed to contributors.
