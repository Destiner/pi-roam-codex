## Unreleased

- Desktop side panes keep a rounded selected tab even when only one view is open. Tabs share space as the pane narrows, with Close at the end of each tab and Add just after the strip.
- Queued and steered messages now show uploaded image previews above the caption, just like sent messages. Other files keep their chips.
- The desktop Chat tab now shows the session name and opens its available Pi actions. The sidebar keeps Collapse, Things and Search together. Collapsing it no longer repeats the session title in the window bar.
- Live and completed activity now expands in the conversation. The 32px rows have an 8px indent and no guides. Selecting a step opens just its details in the inspector or phone sheet.
- Centralized shared styles, layout measurements and component patterns without changing the default look. Added a [design guide](docs/design-system.md) and `node scripts/check-design.mjs` to catch drift.
- Moved **Queued** and **Steered** above each pending message, including consecutive messages. Matched the visible size of Edit and Cancel without changing their hit targets.
- Added removable image previews above the prompt and a blue drop target across the conversation. Supported sent images appear as compact thumbnails above their caption, with Pi’s own viewer and file actions.
- Grouped provider sign-in links with their waiting status and separated help from Cancel. Long method names now wrap, and device-code steps line up with their numbers.
- Fixed the stretched edit pencil on creation sheets, softened selected rows, and kept Radius and port actions readable in narrow settings panes.
- Gave incoming messages a softer rounded background, more room for text and a sender line that wraps without hiding failed or stopped outcomes.
- Matched the first outgoing message and loading placeholder to the loaded conversation, including in narrow panes.
- Matched the sender and text styling in code review threads. Long names, paths and timestamps no longer compete with the action buttons in narrow panes.
- Aligned the desktop sidebar header, Search and compact expand button with the workspace tabs.
- Matched Back links and secondary actions across settings, sharing, Inbox and plugin pages.
- Simplified the pending plugin changes icon to two arrows. Routine changes and updates stay quiet without hiding warnings.
- Rebalanced icon sizes and strokes across the app, including the sidebar’s three layer states, live and completed activity, sharing, attachments and both image viewers.
- Unified request cards, Review dialogs, Inbox decisions and confirmations, including the phone drawers.
- Aligned temporary Admin indicators and fixed clipped Take back and other actions beside long row descriptions.
- Simplified MCP server statuses, folder headings and empty states. Narrow panels stack metadata below names.
- Distinguished quoted replies from the surrounding message with muted text, a vertical rule and clearer spacing.
- Added 40px of space between the last message and the composer.
- Simplified compaction to a text divider without icons or Cancel. The completed label still opens the summary when available.
- Replaced the earlier-message loading label with a small centered spinner. Reduced motion and forced colors keep the text.
- Moved desktop account access to the sidebar avatar menu and placed plugin and connection notices above the account row. Phone navigation is unchanged.

## [0.1.0]

A reversible web theme for Pi Roam 1.10.

- Centered conversations, static activity summaries, and a combined model and effort picker.
- Compact transcript summaries for plugin changes and other standalone tool results, with native Open actions.
- Project-first desktop sidebar, compact navigation and Rounded icons.
- Balanced controls and phone layouts, with the session and project titles on one baseline.
- Quiet workspace tabs, files, developer tools, documents, viewers and widgets.
- Grouped settings, providers, plugins, projects, sharing and inbox.
- Aligned sidebar hover targets, rounded tooltips, responsive settings headers and borderless inline fields.
- Shared inset dividers, aligned access rows, clean empty states, compact choice marks and command breadcrumbs.
- Light and dark themes, keyboard focus, native high-contrast icons and larger touch targets.
- Consistent search, multiline and rename fields, including focus, error and disabled states.
- Responsive suggestions, provider names and descriptions; larger touch targets for settings and inline edits.
- Clearer queued-message notes and access to saved reasoning effort when a session’s model is no longer available.
