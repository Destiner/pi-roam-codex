# Codex UI

A Codex-inspired interface for Pi Roam. Organize sessions by project, follow tool runs in a compact transcript, and change the model and reasoning effort without leaving the composer.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/preview-dark.png">
  <img src="docs/preview-light.png" alt="Pi Roam showing a project sidebar, conversation with compact tool summaries, and a combined model and effort picker in the composer.">
</picture>

[Dark preview](docs/preview-dark.png) · [Light preview](docs/preview-light.png) · Sample data rendered with Pi components

## Install

Tested with **Pi Roam 1.10.0**. In **Plugins → Add plugin**, paste this source:

```text
git:github.com/Destiner/pi-roam-codex
```

Review the plugin, install **Codex UI** (`destiner.codex-ui`) and apply the changes. Alternatively, with Pi Roam running:

```sh
pi-roam plugin install git:github.com/Destiner/pi-roam-codex
```

To restore Pi’s default interface, turn off **Codex UI** in **Plugins** and apply. If you already use a local checkout, keep just one source enabled.

## What changes

- **Navigation:** pinned sessions, projects and standalone sessions in a resizable sidebar, with a compact mode and a phone drawer. On desktop, open **Your settings** from the sidebar avatar. Connection and plugin notices appear just above it.
- **Chat header:** click the selected chat’s title or its chevron for Pi’s available session actions, including Pin, Rename, Share, Copy link, Move to project, Archive and Delete. With other tabs open, the first click selects the chat.
- **Conversation:** centered messages and a rounded composer. Expand any live or completed activity summary inline. Select a step to see its details in a side panel or phone sheet. Message timestamps and Quote are hidden; Copy, pending notes and sidebar times remain.
- **Workspace:** compact tabs, file rows, terminal controls and document toolbars. Settings, provider setup, sharing and the inbox use grouped rows.
- **Appearance:** system typography, rounded icons, light and dark themes, visible keyboard focus and larger touch targets.

This is a web-only plugin. It has no server or worker facet and stores no preferences of its own. Model and effort changes use Pi’s session controls. Pi still handles access checks, authentication, drafts and file operations. The plugin doesn’t change native system dialogs or the contents of embedded frames.

## Compatibility

Requires `pi.transcript`, `pi.providers`, `pi.coding`, `pi.sessions` and `pi.chrome`. Some styles rely on Pi’s current markup, and some labels are in English. Other plugins replacing the same title bar, screen title, transcript or composer components may conflict.

[Design system and customization](docs/design-system.md) · [Maintenance and local checks](docs/maintenance.md) · [Changelog](CHANGELOG.md)

This is an independent project, not an official Pi or OpenAI product. CSS selectors use short path fragments to identify Material Symbols supplied by Elanor. See the [third-party notice](third-party/elanor-icons/NOTICE) and [Apache 2.0 license](third-party/elanor-icons/LICENSE).
