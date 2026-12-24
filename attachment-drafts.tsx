import { Composer, type ComposerChip, type ComposerValue } from "@earendil-works/elanor-react";
import { CloseIcon, createPortal } from "@earendil-works/pi-roam/v1/web";
import { useLayoutEffect, useRef, useState } from "react";

type Chip = ComposerChip & { kind: string; type?: string; subject?: { path?: string } };
type Preview = { file: File; key: string };
type Tile = Preview & { chip: Chip };
const chipsOf = (value: ComposerValue<Chip>) => value.filter((segment) => typeof segment !== "string");
const sameChips = (a: Chip[], b: Chip[]) => a.length === b.length && a.every((chip, i) => chip === b[i]);

/** Pi replaces each upload in place with a new mention id when it lands. */
function landed(previous: Chip, chip: Chip) {
	const path = chip.subject?.path;
	return (
		previous.kind === "upload" &&
		chip.kind === "mention" &&
		chip.type === "pi.files.file" &&
		previous.label === chip.label &&
		typeof path === "string" &&
		/[/\\][Pp]i[/\\]uploads[/\\][^/\\]+[/\\][a-f0-9]{8}-[^/\\]+$/.test(path)
	);
}

function useTiles(field: HTMLElement) {
	const actions = Composer.useActions<Chip>();
	const chips = Composer.useValue(chipsOf, sameChips);
	const batch = useRef<{ before: Set<string>; files: File[] } | null>(null);
	// Undo can restore the very same chip. Nothing survives the composer or keeps discarded chips alive.
	const [history] = useState(() => new WeakMap<Chip, Preview>());
	const previous = useRef<Chip[]>([]);
	const [tiles, setTiles] = useState<Tile[]>([]);
	useLayoutEffect(() => {
		const zone = field.closest("[data-attach-drop]") ?? field;
		// Observe just the browser files handed to this composer. Pi handles the
		// event, permissions, size limits, upload and insertion as usual.
		function capture(event: Event) {
			const target = event.target;
			if (!(target instanceof Element) || (target.closest("[data-attach-drop]") ?? field) !== zone) return;
			let list: FileList | undefined | null;
			if (
				event.type === "change" &&
				target instanceof HTMLInputElement &&
				target.type === "file" &&
				field.contains(target) &&
				target.nextElementSibling?.matches("[data-composer-attach]")
			)
				list = target.files;
			if (event.type === "paste" && target.closest("[data-message]") && field.contains(target))
				list = (event as ClipboardEvent).clipboardData?.files;
			if (event.type === "drop" && zone.querySelectorAll("[data-composer-field]").length === 1)
				list = (event as DragEvent).dataTransfer?.files;
			if (!list) return;
			const files = [...list].filter((file) => file.size <= 25 * 1024 * 1024);
			const pending = { before: new Set(chipsOf(actions.getValue()).map((chip) => chip.id)), files };
			batch.current = pending;
			// A rejected drop (or a drag that Pi treats as a mention) inserts no upload.
			setTimeout(() => {
				if (batch.current === pending) batch.current = null;
			}, 0);
		}
		const lifetime = new AbortController();
		for (const name of ["paste", "drop", "change"])
			zone.addEventListener(name, capture, { capture: true, passive: true, signal: lifetime.signal });
		return () => lifetime.abort();
	}, [actions, field]);
	useLayoutEffect(() => {
		const pending = batch.current;
		batch.current = null;

		if (pending) {
			const added = chips.filter((chip) => chip.kind === "upload" && !pending.before.has(chip.id));
			if (added.length === pending.files.length && added.every((chip, i) => chip.label === pending.files[i].name)) {
				added.forEach((chip, i) => {
					const file = pending.files[i];
					if (/^image\/(png|jpeg|gif|webp|avif|bmp)$/i.test(file.type)) history.set(chip, { key: chip.id, file });
				});
			}
		}
		const before = previous.current;
		previous.current = chips;
		const replaced =
			!pending &&
			before.length === chips.length &&
			chips.every(
				(chip, i) =>
					(chip.id === before[i].id &&
						chip.kind === before[i].kind &&
						chip.label === before[i].label &&
						chip.subject?.path === before[i].subject?.path) ||
					landed(before[i], chip),
			);
		const tiles = chips.flatMap((chip, i) => {
			const preview = history.get(chip) ?? (replaced ? history.get(before[i]) : undefined);
			if (!preview) return [];
			history.set(chip, preview);
			return [{ chip, ...preview }];
		});
		setTiles(tiles);
	}, [chips, history]);
	return tiles;
}

function TileView({ field, tile }: { field: HTMLElement; tile: Tile }) {
	const { chip, file } = tile;
	const actions = Composer.useActions<Chip>();
	const { disabled, readOnly } = Composer.useStatus();
	const [src, setSrc] = useState<string>();
	const [loaded, ready] = useState(false);
	useLayoutEffect(() => {
		const url = URL.createObjectURL(file);
		setSrc(url);
		return () => URL.revokeObjectURL(url);
	}, [file]);
	useLayoutEffect(() => {
		if (!loaded) return;
		const host = field.querySelector<HTMLElement>(`[data-message] [data-chip-id="${CSS.escape(chip.id)}"]`);
		if (!host) return;
		// Offset Elanor’s single separator when its image moves onto the strip.
		host.dataset.dcPreview = host.nextSibling?.textContent?.startsWith("\u200b ") ? "spaced" : "";
		return () => {
			delete host.dataset.dcPreview;
		};
	}, [field, chip.id, loaded]);
	function remove() {
		if (field.querySelector("[data-message][data-composing]")) return;
		let start = 0;
		const value = actions.getValue();
		for (const [i, part] of value.entries()) {
			if (typeof part === "string") start += part.length;
			else if (part.id !== chip.id) start++;
			else {
				const after = value[i + 1];
				const prior = value[i - 1];
				const space =
					typeof after === "string" && after.startsWith(" ") && (i === 0 || after === " " || prior === " ");
				if (actions.insert([], { at: { start, end: start + (space ? 2 : 1) } })) actions.focus({ at: "caret" });
				return;
			}
		}
	}
	return (
		<div data-dc-tile="" hidden={!loaded} title={file.name}>
			<img src={src} alt={file.name} draggable={false} onLoad={() => ready(true)} onError={() => ready(false)} />
			<button type="button" disabled={disabled || readOnly} aria-label={`Remove ${file.name}`} onClick={remove}>
				<CloseIcon size={14} />
			</button>
		</div>
	);
}

export function DraftPreviews({ field }: { field: HTMLElement }) {
	const tiles = useTiles(field);
	const blank = Composer.useValue((value: ComposerValue<Chip>) =>
		value.every((part) => typeof part !== "string" || !part.trim()),
	);
	if (!tiles.length) return null;
	return createPortal(
		<div data-dc-previews="" data-blank={blank ? "" : undefined}>
			{tiles.map((tile) => (
				<TileView key={tile.key} field={field} tile={tile} />
			))}
		</div>,
		field,
	);
}
