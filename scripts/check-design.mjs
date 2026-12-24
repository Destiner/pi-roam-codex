// A source check for this plugin's flat, Biome-formatted CSS. Not a cascade simulator.
import { readdirSync, readFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const files = readdirSync(root);
const read = (file) => readFileSync(new URL(file, root), "utf8");
const errors = [];
const sheets = files.filter((file) => file.endsWith(".css"));
const imports = Array.from(read("web.tsx").matchAll(/^import\s+["']\.\/(.+\.css)["']/gm), (m) => m[1]);
if (imports[0] !== "tokens.css" || imports[1] !== "base.css" || imports.at(-1) !== "rounded.css") {
	errors.push("web.tsx: load tokens, then base, then components, and the generated Rounded masks last");
}
for (const file of new Set([...sheets, ...imports])) {
	if (!sheets.includes(file) || imports.filter((name) => name === file).length !== 1)
		errors.push(`web.tsx: ${file} must exist and be imported exactly once`);
}

const definitions = new Map();
const consumers = new Map();
const dependencies = new Map();
function use(name, file) {
	if (!consumers.has(name)) consumers.set(name, new Set());
	consumers.get(name).add(file);
}
const refs = (value) => Array.from(value.matchAll(/var\(\s*(--dc-[\w-]+)/g), (match) => match[1]);
for (const file of sheets) {
	const css = read(file).replace(/\/\*[\s\S]*?\*\//g, "");
	for (const name of refs(css)) use(name, file);
	for (const [, name, value] of css.matchAll(/(--dc-[\w-]+)\s*:\s*([^;{}]+)/g)) {
		definitions.set(name, file);
		if (!dependencies.has(name)) dependencies.set(name, new Set());
		for (const ref of refs(value)) dependencies.get(name).add(ref);
	}
	if (file === "tokens.css" || file === "rounded.css") continue;
	if (/:root\s*\{[^{}]*--dc-[\w-]+\s*:/.test(css)) errors.push(`${file}: define root design roles in tokens.css`);
	// Only declarations, not selector fragments, breakpoints, or SVG paths.
	for (const [, property, value] of css.matchAll(/(?:^|[;{}])\s*([\w-]+)\s*:\s*([^;{}]+)(?=[;}])/g)) {
		if (/#(?:[\da-f]{3,8})\b|\b(?:light-dark|rgba?|hsla?|oklch|oklab)\(|\b(?:white|black)\b/i.test(value))
			errors.push(`${file}: ${property}: ${value} — use a color role`);
		if (
			/^(?:font(?:-size|-family)?|--semantic-typography-.*)$/.test(property) &&
			/\dpx\b|system-ui|monospace/.test(value)
		)
			errors.push(`${file}: ${property}: ${value} — use the type scale`);
	}
}

for (const file of files.filter((name) => /\.tsx?$/.test(name))) {
	const source = read(file);
	for (const [, name] of source.matchAll(/\.setProperty\(\s*["'](--dc-[\w-]+)["']/g)) definitions.set(name, file);
	for (const [, name] of source.matchAll(/\.getPropertyValue\(\s*["'](--dc-[\w-]+)["']/g)) use(name, file);
	if (/<\w+Icon\b[^>]*\b(?:size|width|height|color)=/.test(source))
		errors.push(`${file}: size and color icons in their component CSS`);
}
// The file-mention layout reads computed pixels, not unresolved rem or calc() strings.
const lengths = new Set();
for (const [, name, body] of read("tokens.css").matchAll(/@property\s+(--dc-[\w-]+)\s*\{([^{}]+)\}/g)) {
	if (/syntax:\s*["']<length>["']/.test(body) && /inherits:\s*true/.test(body)) lengths.add(name);
}
for (const name of ["--dc-thumbnail-size", "--dc-thumbnail-gap"]) {
	if (!lengths.has(name)) errors.push(`tokens.css: register ${name} as an inherited <length>`);
}
for (const [name, sources] of consumers) {
	if (!definitions.has(name)) errors.push(`${[...sources].join(", ")}: undefined ${name}`);
}
const visited = new Set();
function visit(name, path) {
	if (path.includes(name)) errors.push(`Token cycle: ${[...path, name].join(" → ")}`);
	if (visited.has(name)) return;
	visited.add(name);
	for (const child of dependencies.get(name) ?? []) visit(child, [...path, name]);
}
for (const [name, file] of definitions) {
	if (!consumers.has(name)) errors.push(`${file}: unused ${name}`);
	visit(name, []);
}

// These surfaces must agree even when mounted in different panes or portals.
const shared = {
	column: ["session.css", "composer.css", "steps.css"],
	"bubble-radius": ["session.css", "attachment-messages.css"],
	"step-row": ["activity.css", "steps.css"],
	"step-inset": ["activity.css", "steps.css"],
	"tab-height": ["workspace.css", "sidebar.css"],
	"row-inset": ["rows.css", "sign-in.css", "inbox.css"],
	"quote-border": ["session.css", "documents.css"],
	"thumbnail-size": ["attachment-messages.css", "attachment-sent.tsx"],
	"thumbnail-gap": ["attachment-drafts.css", "attachment-messages.css", "attachment-sent.tsx"],
};
for (const [role, surfaces] of Object.entries(shared)) {
	for (const file of surfaces) {
		if (!consumers.get(`--dc-${role}`)?.has(file)) errors.push(`${file}: expected shared --dc-${role}`);
	}
}
if (errors.length) {
	console.error(errors.join("\n"));
	process.exitCode = 1;
} else {
	console.log(`Design checks passed: ${sheets.length} stylesheets, ${definitions.size} custom properties.`);
}
