import type { SessionId } from "@earendil-works/pi-roam/v1";
import type { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import { AgentConversation } from "@earendil-works/pi-roam/v1/sessions";
import { type EntryRecord, useAction, useHeld, useMe } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useEffectEvent } from "react";
import { type PictureSource, pictures, upload } from "./attachment-source.ts";

type Tile = { button: HTMLElement; blob: Blob };

const file = '[data-mention-type="pi.files.file"]';
const own = '[data-transcript-user="own"][data-align="end"]';

function sourceOf(message: HTMLElement): PictureSource | undefined {
	const row = message.closest<HTMLElement>("[data-row-key]")?.dataset;
	const id = Number(row?.rowKey?.slice(2));
	if (!row || !Number.isSafeInteger(id) || id <= 0) return;
	if (message.hasAttribute("data-pending")) {
		if (row.rowKey === `q:${id}` && row.scrollAnchor === row.rowKey) return { kind: "queued", item: id };
	} else if (row.rowKey === `e:${id}` && row.scrollAnchor === `entry:${id}`) {
		return { kind: "entry", entry: id as EntryRecord["id"], message: 0 };
	}
}

/** Keep only a small crop in long transcripts. The original button still opens Pi's quick look. */
async function thumbnail(blob: Blob) {
	const src = URL.createObjectURL(blob);
	try {
		const image = new Image();
		image.src = src;
		await image.decode();
		const canvas = document.createElement("canvas");
		// Bound bitmap memory independently of the display size.
		canvas.width = canvas.height = 160;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;
		const { naturalWidth: w, naturalHeight: h } = image;
		const side = Math.min(w, h);
		ctx.drawImage(image, (w - side) / 2, (h - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
		return await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
	} catch {
		return;
	} finally {
		URL.revokeObjectURL(src);
	}
}

function display(message: HTMLElement, tiles: Tile[], signal: AbortSignal) {
	const urls = tiles.map(({ button, blob }) => {
		const url = URL.createObjectURL(blob);
		button.style.setProperty("--dc-thumbnail", `url("${url}")`);
		button.dataset.dcThumbnail = "";
		return url;
	});
	const body = message.querySelector('[class*="message-module_body__"] > p:only-child');
	const empty =
		body &&
		[...body.childNodes].every((node) =>
			node instanceof HTMLElement ? node.hasAttribute("data-dc-thumbnail") : !node.textContent?.trim(),
		);
	const simple =
		body &&
		[...body.childNodes].every((node) => node instanceof HTMLElement || !/[ \t]{2}|\t/.test(node.textContent ?? ""));
	message.dataset.dcUploads = empty ? "only" : simple ? "simple" : "caption";
	// The buttons stay in the paragraph for selection, drag, keyboard and the native viewer.
	// Registered <length> tokens give us CSS pixels; CSS owns all physical offsets.
	let columns = 0;
	const layout = () => {
		const style = getComputedStyle(message);
		const size = Number.parseFloat(style.getPropertyValue("--dc-thumbnail-size"));
		const gap = Number.parseFloat(style.getPropertyValue("--dc-thumbnail-gap"));
		if (!(size > 0 && gap >= 0)) return;
		const cols = Math.max(1, Math.floor((message.clientWidth + gap) / (size + gap)));
		if (columns === cols) return;
		columns = cols;
		const rows = Math.ceil(tiles.length / cols);
		message.style.setProperty("--dc-thumbnail-rows", String(rows));
		message.style.setProperty("--dc-thumbnail-columns", String(Math.min(tiles.length, cols)));
		tiles.forEach(({ button }, index) => {
			const row = Math.floor(index / cols);
			const right = Math.min(tiles.length, (row + 1) * cols) - index - 1;
			button.style.setProperty("--dc-thumbnail-column", String(right));
			button.style.setProperty("--dc-thumbnail-row", String(row - rows));
		});
	};
	layout();
	let frame = 0;
	const resize = new ResizeObserver(() => {
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(layout);
	});
	resize.observe(message, { box: "border-box" });
	// A larger tile and a smaller gap can change the column count without changing the strip height.
	resize.observe(tiles[0].button);
	signal.addEventListener("abort", () => {
		resize.disconnect();
		cancelAnimationFrame(frame);
		delete message.dataset.dcUploads;
		message.style.removeProperty("--dc-thumbnail-rows");
		message.style.removeProperty("--dc-thumbnail-columns");
		tiles.forEach(({ button }, index) => {
			delete button.dataset.dcThumbnail;
			for (const key of ["--dc-thumbnail", "--dc-thumbnail-column", "--dc-thumbnail-row"])
				button.style.removeProperty(key);
			URL.revokeObjectURL(urls[index]);
		});
	});
}

export function SentPreviews({
	field,
	session,
	conversation,
}: {
	field: HTMLElement;
	session: SessionId;
	conversation: ConversationKey;
}) {
	const me = useMe();
	const person = me?.kind === "person" ? me.person : undefined;
	const hold = useHeld(AgentConversation, { session, conversation }, [] as const);
	const held = hold.kind === "ready" ? hold.held : undefined;
	const read = held?.can.read;
	const action = useAction(held);
	const ask = useEffectEvent(action.overlap);
	useEffect(() => {
		const zone = field.closest("[data-attach-drop]");
		if (!zone || !read || !person) return;
		const active = new Map<HTMLElement, AbortController>();
		function belongs(message: HTMLElement) {
			return (
				message.matches(own) &&
				message.closest("[data-attach-drop]") === zone &&
				message.closest("[data-transcript]")?.getAttribute("data-transcript") === conversation
			);
		}
		async function show(message: HTMLElement) {
			const source = sourceOf(message);
			if (!read || !person || !source || !belongs(message)) return;
			const chips = [...message.querySelectorAll<HTMLElement>(file)];
			const signal = active.get(message)?.signal;
			if (!signal || !chips.some(upload)) return;
			const result = await ask((ctx) => pictures(read, person, source, chips, signal, ctx));
			if (signal.aborted || result.kind !== "done") return;
			const tiles: Tile[] = [];
			for (const picture of result.value) {
				const blob = await thumbnail(picture.blob);
				if (signal.aborted) return;
				if (blob) tiles.push({ button: picture.button, blob });
			}
			if (tiles.length && belongs(message) && chips.every((chip) => message.contains(chip)))
				display(message, tiles, signal);
		}
		const visible = new IntersectionObserver(
			(entries) => {
				for (const { target, isIntersecting } of entries) {
					if (!isIntersecting || !(target instanceof HTMLElement)) continue;
					visible.unobserve(target);
					void show(target);
				}
			},
			{ rootMargin: "160px" },
		);
		function track(node: Element) {
			const message = node.closest<HTMLElement>(own);
			if (!message || active.has(message) || !belongs(message)) return;
			active.set(message, new AbortController());
			visible.observe(message);
		}
		zone.querySelectorAll(`${file} [data-file-chip="place"]`).forEach(track);
		const observer = new MutationObserver((records) => {
			for (const record of records)
				for (const node of record.addedNodes) {
					if (!(node instanceof Element)) continue;
					if (node.matches('[data-file-chip="place"]')) track(node);
					else if (node.childElementCount) node.querySelectorAll('[data-file-chip="place"]').forEach(track);
				}
			for (const [message, controller] of active)
				if (!zone.contains(message) || !belongs(message)) {
					controller.abort();
					visible.unobserve(message);
					active.delete(message);
				}
		});
		observer.observe(zone, {
			childList: true,
			subtree: true,
			attributeFilter: ["data-transcript-user", "data-transcript"],
		});
		return () => {
			observer.disconnect();
			visible.disconnect();
			for (const controller of active.values()) controller.abort();
		};
	}, [field, conversation, person, read]);
	return null;
}
