import { type Context, type PersonId, until, withAbortSignal } from "@earendil-works/pi-roam/v1";
import { inputAuthor, inputMentions, saidParts } from "@earendil-works/pi-roam/v1/harness";
import type { AgentConversation } from "@earendil-works/pi-roam/v1/sessions";
import type { ConversationView, EntryRecord, Held } from "@earendil-works/pi-roam/v1/web";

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

export type PictureSource = { kind: "entry"; entry: EntryRecord["id"]; message: 0 } | { kind: "queued"; item: number };

type QueuedInput = {
	id: number;
	mode: string;
	entry?: { kind: string; data?: unknown };
	content?: unknown;
};

async function inputOf(read: Reader, source: PictureSource, ctx: Context) {
	if (source.kind === "queued") {
		// The row already exists. Take one snapshot, not a subscription to every streamed token.
		const view = (await until(read.view, () => true, ctx)) as ConversationView | null;
		const inbox = view?.docs["pi.inbox"] as { items?: readonly QueuedInput[] } | undefined;
		const item = inbox?.items?.find(({ id }) => id === source.item);
		return item?.mode === "followUp" || item?.mode === "steer" ? item : undefined;
	}
	const id = source.entry;
	const page = await read.entries({ minEntry: id, maxEntry: id, limit: 1 }, ctx);
	const entry = page.items[0] as EntryRecord | undefined;
	const message = entry?.model?.[0];
	if (entry?.id === id && message?.role === "user") return { entry, content: message.content };
}

/** Pair by input, mention order and expansion offset, never by filename.
 * Pi 1.10 keeps an emptied.type marker at each original image part, even in the queue.
 * Only ask the conversation's Read capability for those images, never the file system. */
export async function pictures(
	read: Reader,
	person: PersonId,
	source: PictureSource,
	chips: HTMLElement[],
	signal: AbortSignal,
	context: Context,
) {
	const ctx = withAbortSignal(signal, context);
	const input = await inputOf(read, source, ctx);
	if (!input?.entry || !Array.isArray(input.content) || signal.aborted) return [];
	const { entry } = input;
	const author = inputAuthor(entry);
	if (author?.kind !== "person" || author.person !== person) return [];
	const content: Block[] = input.content;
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
		const bytes = await read.image({ ...source, part }, ctx);
		total += bytes.byteLength;
		if (total > 32 * 1024 * 1024) break;
		const blob = picture(bytes as Uint8Array<ArrayBuffer>);
		if (blob) result.push({ button, blob });
	}
	return result;
}
