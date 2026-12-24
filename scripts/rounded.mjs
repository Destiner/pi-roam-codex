// Authoring tool only, not loaded by Pi. Run with the local Elanor icon directory
// as the argument after upgrading Pi. No runtime dependencies or DOM rewrites.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Rounded: 24-unit drawing grid, 1.6-unit stroke. Keep open contours open.
const glyphs = {
	"dock-to-right": "M12 2.9c7.7 0 9.2 1.6 9.2 9.1s-1.5 9.1-9.2 9.1-9.2-1.6-9.2-9.1S4.3 2.9 12 2.9ZM9 3.5v17M5.9 8.5v3",
	"edit-square":
		"M19.9 12.5c0 6.6-2.4 8.5-8.6 8.5C5 21 3 18.8 3 12.5S5 4 11.4 4M9 15l.6-3.4 7.8-8.3a2.3 2.3 0 0 1 3.3 3.2l-8 7.9ZM15.5 5.8l3 3",
	search: "M18.3 10.7a7.6 7.6 0 1 1-15.2 0 7.6 7.6 0 1 1 15.2 0ZM16.1 16.1 21 21",
	inbox: "M3 12c0-6.4 1.3-8 9-8s9 1.6 9 8-1.3 8-9 8-9-1.6-9-8ZM3.5 12h3c2.8 0 1.8 3 5.5 3s2.7-3 5.5-3h3",
	settings:
		"M10.2 3.8Q12 2 13.8 3.8q1.2 1.1 2.9 1 2.5-.2 2.5 2.5-.1 1.7 1 2.9 1.8 1.8 0 3.6-1.1 1.2-1 2.9.2 2.5-2.5 2.5-1.7-.1-2.9 1-1.8 1.8-3.6 0-1.2-1.1-2.9-1-2.5.2-2.5-2.5.1-1.7-1-2.9-1.8-1.8 0-3.6 1.1-1.2 1-2.9-.2-2.5 2.5-2.5 1.7.1 2.9-1ZM15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0",
	folder: "M3 9q0-5 4-5h1.2c4.2 0 3.1 3.3 7.2 3.3H17q4 0 4 4.6v2.9c0 4.4-1.7 5.2-9 5.2s-9-.8-9-5.2ZM7 11h4",
	"folder-open":
		"M3 16V8q0-4 4-4c5 0 3.4 3 7.4 3h1.2q3.4 0 3.4 3.8M3 16l1.1-3q.8-2.2 3.5-2.2h11.2q3.2 0 2.3 3.6L20 17.5Q19.4 20 16.5 20h-10Q3 20 3 16Z",
	layers:
		"M4 7l6.4-3.5q1.6-.9 3.2 0L20 7q2 1.1 0 2.2l-6.4 3.5q-1.6.9-3.2 0L4 9.2Q2 8.1 4 7ZM3.5 12.8l6.9 3.8q1.6.9 3.2 0l6.9-3.8M3.5 16.8l6.9 3.8q1.6.9 3.2 0l6.9-3.8",
	"content-copy": "M7 11q0-4 4-4h6q4 0 4 4v6q0 4-4 4h-6q-4 0-4-4ZM3 15V7q0-4 4-4h8",
	"arrow-upward": "M12 20V4m-7 8 5.2-6.4q1.8-2.3 3.6 0L19 12",
	add: "M4.5 12h15M12 4.5v15",
	"expand-more": "M5 9l5.2 5q1.8 1.8 3.6 0L19 9",
	"chevron-right": "m9 5 5 5.2q1.8 1.8 0 3.6L9 19",
	close: "M6 6l12 12M18 6 6 18",
	terminal: "M12 4C4 4 3 5 3 12s1 8 9 8 9-1 9-8-1-8-9-8ZM7 9l2.6 2.2q.8.8 0 1.6L7 15m6.5 0h3",
	archive: "M5 4h14q2 0 2 2t-2 2H5Q3 8 3 6t2-2Zm0 4v7q0 5 5 5h4q5 0 5-5V8m-9 5h4",
	check: "M4 12.5l4.4 4.6q1 1 2-.1L20 6.7",
	"arrow-back": "M20 12H4m8-7-6.4 5.2q-2.3 1.8 0 3.6L12 19",
	"arrow-downward": "M12 4v16m-7-8 5.2 6.4q1.8 2.3 3.6 0L19 12",
	"expand-less": "M5 15l5.2-5q1.8-1.8 3.6 0l5.2 5",
	"chevron-left": "m15 5-5 5.2q-1.8 1.8 0 3.6l5 5.2",
	"close-small": "M7 7l10 10M17 7 7 17",
	"dock-to-left":
		"M12 2.9c7.7 0 9.2 1.6 9.2 9.1s-1.5 9.1-9.2 9.1-9.2-1.6-9.2-9.1S4.3 2.9 12 2.9ZM15 3.5v17M18.1 8.5v3",
	menu: "M4 6.5h16M4 12h16M4 17.5h16",
	"more-horiz": "M5 12h.01M12 12h.01M19 12h.01",
	unarchive: "M5 4h14q2 0 2 2t-2 2H5Q3 8 3 6t2-2Zm0 4v7q0 5 5 5h4q5 0 5-5V8m-10 6 3-3 3 3m-3-3v6",
	stop: "M12 5.7c5.4 0 6.3.9 6.3 6.3s-.9 6.3-6.3 6.3-6.3-.9-6.3-6.3.9-6.3 6.3-6.3Z",
	home: "M3.4 10.7Q3.4 9 5 7.9l5.1-4q1.9-1.5 3.8 0l5.1 4q1.6 1.1 1.6 2.8v6.1q0 4.1-4.1 4.1h-9q-4.1 0-4.1-4.1zM9 20.5v-4a3 3 0 0 1 6 0v4",
	edit: "M4 15.8 15.9 3.9a3 3 0 0 1 4.2 4.2L8.2 20l-5.3 1.1Zm10-10 4.2 4.2",
	draw: "M3 20c4 2 6-2 9-1s4 3 9 0M5 13 14 4a2.3 2.3 0 0 1 3.4 3.2l-9 9-4.4 1.1Z",
	delete:
		"M3 6.5h18m-15.5 0 .9 11.3q.2 3.1 3.8 3.1h3.6q3.6 0 3.8-3.1l.9-11.3M9 6V4.5Q9 3 11 3h2q2 0 2 1.5V6m-5 4.5.3 6m3.7-6-.3 6",
	keep: "M13.5 3.5 20.5 10.5M14.5 5l-6.1 4.3-2.3.1q-3 .2-.8 2.4l6.9 6.9q2.1 2 2.4-.8l.1-2.3L19 9.5M9 15l-6 6",
	"keep-off":
		"M13.5 3.5l7 7M14.5 5l-3.2 2.2M19 9.5l-2.3 3.4M7 9.5H6q-2.8.1-.7 2.3l6.9 6.9q2.1 2 2.4-.8v-1M9 15l-6 6M3 3l18 18",
	"move-up":
		"M9.5 18H8a5.5 5.5 0 0 1 0-11h1.5M7 4l3 3-3 3m8-6h4q2 0 2 2v2q0 2-2 2h-4q-2 0-2-2V6q0-2 2-2Zm0 10h4q2 0 2 2v2q0 2-2 2h-4q-2 0-2-2v-2q0-2 2-2Z",
	"open-in-new": "M12 4H8Q3.5 4 3.5 9v7q0 4.5 4.5 4.5h7.5q4.5 0 4.5-4.5v-4M11 13 20.5 3.5m-6 0h6v6",
	"open-in-full": "M14 4h6v6m0-6-6.5 6.5M10 20H4v-6m0 6 6.5-6.5",
	compress: "M4 10h6V4m0 6-7-7m17 11h-6v6m0-6 7 7",
	"filter-list": "M3 6h18M6.5 12h11M10 18h4",
	download: "M12 3v12m-5-5 5 5 5-5M4 15v1q0 4.5 4.5 4.5h7Q20 20.5 20 16v-1",
	"upload-file": "M5 12V7q0-4 4-4h5l5 5v9q0 4-4 4H9q-4 0-4-4v-5m9-8v3q0 2 2 2h3m-7 8v-6m-3 3 3-3 3 3",
	description: "M5 8q0-5 5-5h4l5 5v8q0 5-5 5h-4q-5 0-5-5Zm9-4v3q0 2 2 2h3M9 12h6m-6 4h4",
	draft: "M5 8q0-5 5-5h4l5 5v8q0 5-5 5h-4q-5 0-5-5Zm9-4v3q0 2 2 2h3",
	image: "M12 3c7.5 0 9 1.5 9 9s-1.5 9-9 9-9-1.5-9-9 1.5-9 9-9ZM4 17l4.3-4.2q1.4-1.4 3 0l2.5 2.4 2-2q1.2-1.1 2.4 0L21 16m-4.4-7.1a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 1 1 3.2 0",
	"broken-image":
		"M5.1 5.1Q3 7 3 12q0 9 9 9 5 0 6.9-2.1M9 3.2Q10 3 12 3q9 0 9 9 0 1.5-.2 3M4 17l3.5-3.5q1.5-1.5 3 0l4 4M3 3l18 18",
	"fit-screen": "M3 8V6q0-3 3-3h2m8 0h2q3 0 3 3v2m0 8v2q0 3-3 3h-2m-8 0H6q-3 0-3-3v-2M7 9h10v6H7Z",
	"zoom-in": "M18 10.7a7.3 7.3 0 1 1-14.6 0 7.3 7.3 0 1 1 14.6 0Zm-2 5.3 5 5M7.7 10.7h6m-3-3v6",
	"zoom-out": "M18 10.7a7.3 7.3 0 1 1-14.6 0 7.3 7.3 0 1 1 14.6 0Zm-2 5.3 5 5M7.7 10.7h6",
	"chat-bubble": "M4 16C1 6 5 3.5 12 3.5c6 0 9 2 9 8s-3 8-9 8q-2 0-4-.6l-4.5 1.8Z",
	forum: "M3 11V7q0-4 4-4h5q5 0 5 4v3q0 4-5 4H7l-4 2zm5 6q.8 2 4.2 2H17l4 2V10",
	reply: "M10 5 3 11l7 6v-4c5 0 8.5 1 11 5-.4-8-5-10-11-10Z",
	"subdirectory-arrow-right": "M5 4v8q0 3 3 3h12m-5-5 5 5-5 5",
	link: "M10.5 7.5l3-3a4.24 4.24 0 0 1 6 6l-3 3M13.5 16.5l-3 3a4.24 4.24 0 0 1-6-6l3-3M9 15l6-6",
	lock: "M5 15q0-5 4.5-5h5q4.5 0 4.5 5v1q0 5-4.5 5h-5Q5 21 5 16Zm3-5V7a4 4 0 0 1 8 0v3m-4 4v3",
	key: "M11 9A5.1 5.1 0 1 1 15 13l-3 3H9.5v2.5H7V21H3v-4Zm6-2h.1",
	person:
		"M16 7.1a4 4 0 1 1-8 0 4 4 0 1 1 8 0Zm-4 7.3c-4.7 0-7.8 2-7.8 4.6 0 2.4 15.6 2.4 15.6 0 0-2.6-3.1-4.6-7.8-4.6Z",
	group: "M12 8a3.6 3.6 0 1 1-7.2 0A3.6 3.6 0 1 1 12 8Zm-3.6 6.4C4.2 14.4 2 16.5 2 19c0 1.8 12.8 1.8 12.8 0 0-2.5-2.2-4.6-6.4-4.6ZM15 5a3.4 3.4 0 0 1 0 6.8m2 2.8q5 .4 5 4.4 0 1.2-4.2 1.2",
	"person-add":
		"M12.8 7.6a3.8 3.8 0 1 1-7.6 0 3.8 3.8 0 1 1 7.6 0ZM2.5 19.8c0-7.4 13-7.4 13 0M18.3 7.2v6.4M15.1 10.4h6.4",
	"person-remove": "M12.8 7.6a3.8 3.8 0 1 1-7.6 0 3.8 3.8 0 1 1 7.6 0ZM2.5 19.8c0-7.4 13-7.4 13 0M15.1 10.4h6.4",
	logout: "M11 4H8Q4 4 4 8v8q0 4 4 4h3m-1-8h11m-4-4 4 4-4 4",
	visibility: "M2 12Q6 5 12 5q6 0 10 7-4 7-10 7T2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
	"visibility-off":
		"M3 3l18 18M5.8 6.9Q3.6 9 2 12q4 7 10 7 2.5 0 4.5-1.1M9 5.4Q16.6 3 22 12q-1 2-2.7 3.6M9 9a4 4 0 0 0 6 6",
	public:
		"M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0ZM3.5 12h17M12 3.5c-4.7 4.3-4.7 12.7 0 17 4.7-4.3 4.7-12.7 0-17Z",
	warning: "M10 4.8q2-3.6 4 0l7 12.4q1.6 3.1-2.1 3.1H5.1q-3.7 0-2.1-3.1ZM12 9v4.5m0 3.2v.1",
	info: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM11 11h1v5h1M12 7.7v.1",
	error: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7.5v5.1m0 3.6v.1",
	"task-alt": "M21 11.5V12a9 9 0 1 1-6-8.5M8 11.5l3.5 3.5 9-10",
	"stop-circle": "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM9 9h6v6H9z",
	"auto-awesome": "M10 5q.9 7.1 7.5 8.1Q11 14.2 10 21 8.8 14.2 2 13.1 8.8 12 10 5ZM18 2v6m-3-3h6m-2 11v4m-2-2h4",
	bolt: "M14 2.7 4.5 13h6.6L10 21.3 19.5 11h-6.6Z",
	refresh: "M20.5 9a8.8 8.8 0 1 0-.4 7M20.5 4.2V9h-4.8",
	history: "M3.5 9a8.8 8.8 0 1 1 .4 7M3.5 4.2V9h4.8M12 7.6V12l3 2",
	"restart-alt": "M11 4.6a8 8 0 1 1-6.8 6.2M14.5 2 11 4.6 14 8",
	undo: "M4 11l5-5M4 11l5 5M4 11h9c6.5 0 7.5 3.5 7.5 8",
	redo: "M20 11l-5-5m5 5-5 5m5-5h-9c-6.5 0-7.5 3.5-7.5 8",
	code: "M8 6.5 3.5 11q-1 1 0 2L8 17.5M16 6.5l4.5 4.5q1 1 0 2L16 17.5M14 4l-4 16",
	"data-object": "M9 3c-6 0-1 9-6 9 5 0 0 9 6 9m6-18c6 0 1 9 6 9-5 0 0 9-6 9",
	computer: "M8 4h8q5 0 5 5v4q0 4-5 4H8q-5 0-5-4V9q0-5 5-5Zm4 13v3m-5 0h10",
	keyboard:
		"M7 5h10q4.5 0 4.5 4v6q0 4-4.5 4H7q-4.5 0-4.5-4V9q0-4 4.5-4ZM6.5 9h.1m3.5 0h.1m3.5 0h.1m3.5 0h.1M6.5 12h.1m3.5 0h.1m3.5 0h.1m3.5 0h.1M9 15h6",
	"keyboard-command-key": "M9 9H6a3 3 0 1 1 3-3v12a3 3 0 1 1-3-3h12a3 3 0 1 1-3 3V6a3 3 0 1 1 3 3Z",
	apps: "M5 5h.1M12 5h.1M19 5h.1M5 12h.1M12 12h.1M19 12h.1M5 19h.1M12 19h.1M19 19h.1",
	"view-column-2": "M12 3c7.5 0 9 1.5 9 9s-1.5 9-9 9-9-1.5-9-9 1.5-9 9-9Zm0 0v18",
	"view-agenda": "M6 4h12q3 0 3 3t-3 3H6q-3 0-3-3t3-3Zm0 10h12q3 0 3 3t-3 3H6q-3 0-3-3t3-3Z",
	shapes:
		"M7 3.5h1q3 0 3 3V8q0 3-3 3H7q-3 0-3-3V6.5q0-3 3-3ZM17 3l4 7h-8Zm-7 14a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Zm7-4 4 4-4 4-4-4Z",
	steps: "M3 19h6v-5h6V9h6V5",
	"calendar-month":
		"M7 5h10q4 0 4 4v7q0 5-5 5H8q-5 0-5-5V9q0-4 4-4ZM3 10h18M8 3v4m8-4v4M8 14h.1m3.9 0h.1m3.9 0h.1M8 17h.1m3.9 0h.1",
	cloud: "M7.5 19.2a5 5 0 1 1 0-10 6.1 6.1 0 0 1 11.9 2A4.2 4.2 0 0 1 17.3 19.2Z",
	"cloud-off": "M3.5 3.5l17 17M7.5 9.2a5 5 0 0 0 0 10h8.1M9.5 6.1a6.1 6.1 0 0 1 9.9 5.1q3.4 1.9 1.4 5.7",
	"cloud-sync":
		"M5.6 18A5 5 0 0 1 7 8.2a6.4 6.4 0 0 1 12.3 1.2q3.5 1.3 2 5.8M17.5 15a4.3 4.3 0 1 0-.2 4.1M17.5 11.8V15h-3.2",
	build: "M20 5.5 16 9l-3-3 3.5-3.5a6 6 0 0 0-8 7.5L3 16a3.3 3.3 0 0 0 5 4l6-5.5A6 6 0 0 0 20 5.5Z",
	memory:
		"M9 5.5h6q3.5 0 3.5 3.5v6q0 3.5-3.5 3.5H9q-3.5 0-3.5-3.5V9q0-3.5 3.5-3.5ZM9.3 9.3h5.4v5.4H9.3ZM9 2.8v2.7m6-2.7v2.7M9 18.5v2.7m6-2.7v2.7M2.8 9h2.7m-2.7 6h2.7M18.5 9h2.7m-2.7 6h2.7",
	"smart-toy": "M8 7h8q5 0 5 5v3q0 5-5 5H8q-5 0-5-5v-3q0-5 5-5Zm4 0V3m-1 0h2m-5 9v1m8-1v1m-6 3q2 1.4 4 0",
	neurology:
		"M12 7C12 1 5 2 5 7 1 9 2 13 4 15c-1 4 5 8 8 4 3 4 9 0 8-4 2-2 3-6-1-8 0-5-7-6-7 0Zm0 0v12M5 7l2.5 2.5M4 15l3-1m12-7-2.5 2.5M20 15l-3-1",
	"plug-connect":
		"M8 11l5 5-2 2a3.54 3.54 0 0 1-5-5ZM6 18l-3 3m8-13 5 5 2-2a3.54 3.54 0 0 0-5-5ZM18 6l3-3M9 12l1.5-1.5m1.5 4.5 1.5-1.5",
	"settings-ethernet":
		"M7.5 6.5 3.2 11q-.9 1 0 2l4.3 4.5M16.5 6.5l4.3 4.5q.9 1 0 2l-4.3 4.5M8.5 12h.1m3.4 0h.1m3.4 0h.1",
	lan: "M11 3h2q2 0 2 2v1q0 2-2 2h-2q-2 0-2-2V5q0-2 2-2ZM5 16h2q2 0 2 2v1q0 2-2 2H5q-2 0-2-2v-1q0-2 2-2Zm12 0h2q2 0 2 2v1q0 2-2 2h-2q-2 0-2-2v-1q0-2 2-2ZM12 8v4M6 16v-1q0-3 3-3h6q3 0 3 3v1",
	policy: "M12 2.8 20 6v6q0 6-8 9-8-3-8-9V6ZM14 11a2.7 2.7 0 1 1-5.4 0 2.7 2.7 0 1 1 5.4 0Zm-1 2 3 3",
	monitoring: "M4 4v12q0 4 4 4h12M8 15l4-5 3 2 5-7",
	title: "M4 8V6q0-2 2-2h12q2 0 2 2v2m-8-4v16m-3 0h6",
	"menu-book": "M12 6Q7.5 3 3 5v14q4.5-2 9 1 4.5-3 9-1V5q-4.5-2-9 1Zm0 0v14",
	"how-to-vote": "M7 17H4l-2 4h20l-2-4h-3M5 9l7-7 7 7-7 7Zm4.5 0 1.7 1.7 3.3-3.4",
	"ink-eraser": "M11 20H8l-5-5 12-12 6 6Zm-3-9 6 6m-3 3h10",
	"call-split":
		"M12 21v-3q0-2.5-2-4.4L7.5 11Q5.5 9 5.5 6.5V3.5m-3 3 3-3 3 3M12 18q0-2.5 2-4.4l2.5-2.6q2-2 2-4.5v-3m-3 3 3-3 3 3",
	"published-with-changes":
		"M3.4 10a8.9 8.9 0 0 1 17.1-1.5M20.5 4v4.5H16M20.6 14a8.9 8.9 0 0 1-17.1 1.5M3.5 20v-4.5H8",
};
glyphs["keyboard-arrow-up"] = glyphs["expand-less"];
// Pi's rail and command palette use one, two or three layers for the same switch.
glyphs["things-none"] = "M4 10.8l6.4-4q1.6-1 3.2 0l6.4 4q2 1.2 0 2.4l-6.4 4q-1.6 1-3.2 0l-6.4-4q-2-1.2 0-2.4Z";
glyphs["things-content"] =
	"M4 8.5l6.4-3.7q1.6-.9 3.2 0L20 8.5q2 1.1 0 2.2l-6.4 3.7q-1.6.9-3.2 0L4 10.7q-2-1.1 0-2.2ZM3.5 15.3l6.9 3.9q1.6.9 3.2 0l6.9-3.9";

// Elanor aliases keyboard-arrow-left/right/down to the chevron and expand icons.
// It exposes no symbol IDs. Index its single-path icons at build time and only
// style signatures unique within the installed set; no locale or class names.
const dir =
	process.argv[2] ??
	fileURLToPath(new URL("../node_modules/@earendil-works/elanor-icons-react/dist/", import.meta.url));
const library = new Map();
for (const file of readdirSync(dir)) {
	if (!file.endsWith(".js")) continue;
	const match = /createIcon\("[\w]+", "([\d -]+)", "([a-zA-Z\d .,-]+)"\)/.exec(readFileSync(join(dir, file), "utf8"));
	if (match) library.set(file.slice(0, -3), { box: match[1], d: match[2] });
}
function pathSelector(box, attrs) {
	return `svg[viewBox="${box}"][fill="currentColor"][focusable="false"]:has(\n\t\t\t> path:only-child${attrs}\n\t\t)`;
}
function elanor(name) {
	const source = library.get(name);
	if (!source) throw Error(`Missing icon: ${name}`);
	const { box, d } = source;
	const others = [...library.values()].filter((item) => item.box === box && item.d !== d);
	const first = d.slice(0, 16),
		last = d.slice(-16);
	let attrs = `[d^="${first}"][d$="${last}"]`;
	const similar = others.filter((item) => item.d.startsWith(first) && item.d.endsWith(last));
	if (similar.length) {
		let fragment;
		for (let i = 8; i < d.length - 12; i += 4) {
			const part = d.slice(i, i + 12);
			if (similar.every((item) => !item.d.includes(part))) {
				fragment = part;
				break;
			}
		}
		if (!fragment) throw Error(`Ambiguous icon: ${name}`);
		attrs += `[d*="${fragment}"]`;
	}
	return pathSelector(box, attrs);
}
// Pi draws its own layer switch and Share chip outside Elanor.
const share = '[data-coding-here-glyph="share"] > svg[viewBox="63 -876 834 897"][stroke="currentColor"]';
function targets(name) {
	switch (name) {
		case "things-none":
			return [
				pathSelector("0 -960 960 960", '[d^="M480 -216L144 -480"][d$="L261.1 -480Z"]'),
				`[data-dc-layers="none"]\n\t\t${elanor("layers")}`,
			];
		case "things-content":
			return [
				pathSelector("0 -960 960 960", '[d^="M480 -312L144 -576"][d$="L816 -384Z"]'),
				`[data-dc-layers="content"]\n\t\t${elanor("layers")}`,
			];
		case "layers":
			return [elanor(name), pathSelector("0 -960 960 960", '[d^="M480 -394L180 -630"][d$="L780 -330Z"]')];
		case "person-add":
			return [elanor(name), share];
		default:
			return [elanor(name)];
	}
}
// One local SVG sprite. Eleven columns make the mask offsets exact tenths
// of the extra space, even for a 13px disclosure or a high-DPI display.
const grid = 11;
const cell = 24;
const scale = `${100 * grid}%`;
const paths = [];
const rules = [];
let chevronPosition;
for (const [name, d] of Object.entries(glyphs)) {
	const x = paths.length % grid;
	const y = Math.floor(paths.length / grid);
	if (y >= grid) throw Error("Icon grid is full");
	const change =
		name === "stop"
			? ' fill="black" stroke="none"'
			: name === "more-horiz"
				? ' stroke-width="3.07"'
				: name === "apps"
					? ' stroke-width="3.4"'
					: "";
	paths.push(`\t<path id="${name}" transform="translate(${x * cell} ${y * cell})"${change} d="${d}"/>`);
	const pos = `${x * 10}% ${y * 10}%`;
	if (name === "chevron-right") chevronPosition = pos;
	rules.push(
		`\t/* ${name} */\n\t${targets(name).join(",\n\t")} {\n\t\tbackground-color: currentColor;\n\t\tmask: url("./rounded.svg") ${pos} / ${scale} ${scale} no-repeat;\n\t}`,
	);
}
if (!chevronPosition) throw Error("Missing summary chevron");
// Keep the cells aligned if flex layout rounds a dimension by one pixel.
const sheet = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${grid * cell} ${grid * cell}" preserveAspectRatio="none" fill="none" stroke="black" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6">
${paths.join("\n")}
</svg>
`;
writeFileSync(new URL("../rounded.svg", import.meta.url), sheet);
// The native drawing is already solid currentColor. The alpha mask clips it
// and the background together. Removing this stylesheet restores the original.
const output = `/* Generated by scripts/rounded.mjs. Keep the native icons in print and high contrast. */
@media screen and (forced-colors: none) {
	/* Completed calls show the same disclosure as a run in place of Open. */
	:root {
		--dc-chevron-position: ${chevronPosition};
	}
	/* Pi's Share slot is slightly taller than it is wide. */
	${share} {
		align-self: center;
		block-size: auto;
		aspect-ratio: 1;
	}
${rules.join("\n")}
}
`;
writeFileSync(new URL("../rounded.css", import.meta.url), output);
console.log(`Wrote ${rules.length} rounded icons; checked against ${library.size} symbols.`);
