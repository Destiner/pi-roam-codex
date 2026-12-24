import { type Context, type PersonId, withAbortSignal } from "@earendil-works/pi-roam/v1";
import { inputAuthor, inputMentions, saidParts } from "@earendil-works/pi-roam/v1/harness";
import type { AgentConversation } from "@earendil-works/pi-roam/v1/sessions";
import type { EntryRecord, Held } from "@earendil-works/pi-roam/v1/web";

type Reader = NonNullable<Held<typeof AgentConversation>["can"]["read"]>;
type Block = { type: string; text?: string; emptied?: { type: string } };

/** The feed keeps expansion blocks in place, but omits their bytes and MIME. */
function picture(bytes: Uint8Array<ArrayBuffer>) {
	const header = String.fromCharCode(...bytes.subarray(0, 12));
	let type: string;
	if (header.startsWith("\x89PNG\r\n\x1a\n")) type = "image/png";
	else if (header.startsWith("\xff\xd8\xff")) type = "image/jpeg";
	else if (/^GIF8[79]a/.test(header)) type = "image/gif";
	else if (header.startsWith("RIFF") && header.endsWith("WEBP")) type = "image/webp";
	else return;
	return new Blob([bytes], { type });
}

export function upload(chip: HTMLElement) {
	return (
		chip.querySelector('[data-file-chip="place"]') &&
		!chip.closest("[data-transcript-quoted], [data-mention-unavailable]") &&
		chip.parentElement?.matches("button[data-mention-look]")
	);
}

/** Pair by committed entry, mention order and expansion offset, never by filename.
 * Pi 1.10's shownEntry keeps an emptied.type marker at each original image part.
 * Only ask the conversation's Read capability for those images, never the file system. */
export async function pictures(
	read: Reader,
	person: PersonId,
	id: EntryRecord["id"],
	chips: HTMLElement[],
	signal: AbortSignal,
	context: Context,
) {
	const ctx = withAbortSignal(signal, context);
	const page = await read.entries({ minEntry: id, maxEntry: id, limit: 1 }, ctx);
	const entry = page.items[0] as EntryRecord | undefined;
	const message = entry?.model?.[0];
	if (entry?.id !== id || message?.role !== "user" || !Array.isArray(message.content)) return [];
	const author = inputAuthor(entry);
	if (author?.kind !== "person" || author.person !== person || signal.aborted) return [];
	const content: Block[] = message.content;
	const mentions = inputMentions(entry);
	if (!mentions.length || mentions.some(({ blocks }) => !Number.isSafeInteger(blocks) || blocks < 0)) return [];
	const parts = saidParts(content, entry);
	const text = parts[0]?.text;
	let offset = content.length - mentions.reduce((n, mention) => n + mention.blocks, 0);
	if (parts.length !== 1 || typeof text !== "string" || (offset !== 2 && offset !== 3)) return [];
	const found: { button: HTMLElement; part: number }[] = [];
	let end = 0;
	let index = 0;
	for (const mention of mentions) {
		const label = `@${mention.label}`;
		if (mention.at < end || mention.end > text.length || text.slice(mention.at, mention.end) !== label) return [];
		end = mention.end;
		const start = offset;
		offset += mention.blocks;
		if (mention.type !== "pi.files.file") continue;
		const chip = chips[index++];
		if (chip?.querySelector('[data-file-chip="said"]')?.textContent !== label) return [];
		if (mention.outcome !== "expanded" || !upload(chip)) continue;
		const button = chip.parentElement;
		if (!button) continue;
		const images = content
			.slice(start, offset)
			.flatMap((block, i) =>
				block.type === "text" && block.text === "" && block.emptied?.type === "image" ? [start + i] : [],
			);
		if (images.length === 1) found.push({ button, part: images[0] });
	}
	if (index !== chips.length || found.length > 16) return [];
	const result: { button: HTMLElement; blob: Blob }[] = [];
	let total = 0;
	for (const { button, part } of found) {
		if (signal.aborted || !button.isConnected) return [];
		const bytes = await read.image({ kind: "entry", entry: id, message: 0, part }, ctx);
		total += bytes.byteLength;
		if (total > 32 * 1024 * 1024) break;
		const blob = picture(bytes as Uint8Array<ArrayBuffer>);
		if (blob) result.push({ button, blob });
	}
	return result;
}
