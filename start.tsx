// Pi passes the new-session screen through TranscriptColumn, including its
// actual Composer and ModelPicker elements. Keep the native editor and session creation.
import { type ComposerChip, Composer as Editor } from "@earendil-works/elanor-react";
import { type PiRoamPrincipal, reportError, type SessionId } from "@earendil-works/pi-roam/v1";
import { createPortal, useHost, useRegistry } from "@earendil-works/pi-roam/v1/web";
import { ModelPicker, type ModelPickerProps } from "@earendil-works/pi-roam/v1/web/providers";
import { SessionLocation } from "@earendil-works/pi-roam/v1/web/sessions";
import { Composer, type ComposerProps, type TranscriptColumnProps } from "@earendil-works/pi-roam/v1/web/transcript";
import {
	type ComponentProps,
	cloneElement,
	isValidElement,
	type ReactNode,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { DraftPreviews } from "./attachment-drafts.tsx";
import { SentPreviews } from "./attachment-sent.tsx";
import { type StartCommand, StartCommands } from "./contract.web.ts";
import { Picker } from "./picker.tsx";

/** Contracts can be bundled separately, so compare the declared token names,
 * not object identity. Unknown children and variants pass through unchanged. */
function withPicker(child: ReactNode) {
	if (!isValidElement<ComposerProps>(child) || typeof child.type !== "function" || child.type.name !== Composer.name)
		return child;
	const footer = child.props.footer;
	if (
		!isValidElement<ModelPickerProps>(footer) ||
		typeof footer.type !== "function" ||
		footer.type.name !== ModelPicker.name
	)
		return child;
	const { models, value, variant, onChange, onNone, returnFocus, ref } = footer.props;
	if (variant !== "ghost") return child;
	const fallback = () => cloneElement(child, { footer: <InlineChoice fallback={footer} /> });
	if (!onChange || onNone || returnFocus || !models?.some((group) => group.models.length)) return fallback();
	// The native picker includes a warning when a previously chosen model is no longer offered.
	if (
		value &&
		!models.some((row) => row.provider === value.provider && row.models.some((m) => m.model === value.model))
	)
		return fallback();
	return cloneElement(child, {
		footer: (
			<InlineChoice fallback={footer}>
				<Picker models={models} value={value} onChange={onChange} picker={ref ?? null} />
			</InlineChoice>
		),
	});
}
export function Column({ children }: TranscriptColumnProps) {
	const host = useHost<PiRoamPrincipal>();
	const commands = useRegistry(StartCommands);
	const unsupported = useRef<(() => string | undefined) | undefined>(undefined);
	function enhance(child: ReactNode) {
		const picked = withPicker(child);
		if (
			!commands?.length ||
			!isValidElement<ComposerProps>(picked) ||
			typeof picked.type !== "function" ||
			picked.type.name !== Composer.name ||
			picked.props.where.session !== undefined
		)
			return picked;
		return cloneElement(picked, {
			send: commandSend(picked.props.send, commands, host, () => unsupported.current?.()),
			footer: (
				<>
					<CommandInput unsupported={unsupported} />
					{picked.props.footer}
				</>
			),
		});
	}
	let content = children;
	if (
		isValidElement<{ "data-coding-start-composer"?: string; children?: ReactNode }>(children) &&
		children.type === "div" &&
		children.props["data-coding-start-composer"] !== undefined
	) {
		const parts = children.props.children;
		if (Array.isArray(parts)) content = cloneElement(children, {}, ...parts.map(enhance));
	}
	return (
		<div data-dc-column="">
			<div>{content}</div>
		</div>
	);
}

/** Each picker mounts in its own controls, including when panes coexist. */
export function InlineChoice({
	children,
	fallback,
	location,
}: {
	children?: ReactNode;
	fallback: ReactNode;
	location?: ReactNode;
}) {
	const marker = useRef<HTMLElement>(null);
	const [controls, place] = useState<Element | null>(null);
	useLayoutEffect(() => {
		const panel = marker.current?.closest("[data-composer]");
		place(panel?.querySelector("[data-composer-field] > :has([data-composer-send], [data-composer-stop])") ?? null);
	}, []);
	const field = controls?.parentElement;
	const where =
		isValidElement<ComponentProps<typeof SessionLocation>>(location) &&
		typeof location.type === "function" &&
		location.type.name === SessionLocation.name
			? location.props
			: undefined;
	return (
		<>
			<i hidden ref={marker} data-dc-anchor="" />
			{field && <DraftPreviews field={field} />}
			{field && where?.conversation && (
				<SentPreviews field={field} session={where.session} conversation={where.conversation} />
			)}
			{controls && children ? createPortal(<span data-dc-choice="">{children}</span>, controls) : fallback}
		</>
	);
}

/** Pending uploads are flattened to filenames in SendPart; read the editor before its draft clears. */
function CommandInput({ unsupported }: { unsupported: { current: (() => string | undefined) | undefined } }) {
	const actions = Editor.useActions<ComposerChip & { kind: string }>();
	useLayoutEffect(() => {
		unsupported.current = () => {
			const value = actions.getValue();
			return value.some((part) => typeof part !== "string" && (part.kind === "upload" || part.kind === "mention"))
				? value.filter((part) => typeof part === "string").join("")
				: undefined;
		};
		return () => {
			unsupported.current = undefined;
		};
	}, [actions, unsupported]);
	return null;
}

/** Keep the native make and navigation, replacing only its first-message handover. */
export function commandSend(
	send: ComposerProps["send"],
	commands: readonly StartCommand[],
	host: Parameters<StartCommand["send"]>[3],
	unsupported: () => string | undefined,
): ComposerProps["send"] {
	return async (parts, how, context, handOver) => {
		if (how.to !== "agent") return send(parts, how, context, handOver);
		const text = parts.filter((part) => typeof part === "string").join("");
		const raw = unsupported();
		const candidate = raw ?? text;
		const command = candidate.trimStart().startsWith("/")
			? commands.find((item) => item.matches(candidate))
			: undefined;
		if (!command) return send(parts, how, context, handOver);
		if (parts.some((part) => typeof part !== "string") || raw !== undefined)
			throw new Error("Send this command as plain text, without mentions or attachments.");
		let session: SessionId | undefined;
		try {
			// Await both operations with the composer's action context (not a screen-lifetime signal).
			await send(parts, how, context, (created) => {
				session ??= created;
			});
			if (session === undefined) throw new Error("The command could not start a session.");
			await command.send(session, text, context, host);
		} catch (error) {
			// Navigation can unmount the start screen before a command fails. Keep the refusal observable.
			if (session !== undefined) reportError("codex-ui: new-session command failed", error, context);
			throw error;
		}
	};
}
