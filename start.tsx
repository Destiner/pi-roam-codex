// Pi passes the new-session screen through TranscriptColumn, including its
// actual Composer and ModelPicker elements. Change only the footer prop: keep
// the editor, commands, drops, initial choices, permissions and first send.
import { createPortal } from "@earendil-works/pi-roam/v1/web";
import { ModelPicker, type ModelPickerProps } from "@earendil-works/pi-roam/v1/web/providers";
import { Composer, type ComposerProps, type TranscriptColumnProps } from "@earendil-works/pi-roam/v1/web/transcript";
import { cloneElement, isValidElement, type ReactNode, useLayoutEffect, useRef, useState } from "react";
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
	if (variant !== "ghost" || !onChange || onNone || returnFocus || !models?.some((group) => group.models.length))
		return child;
	// The native picker includes a warning when a previously chosen model is no longer offered.
	if (
		value &&
		!models.some((row) => row.provider === value.provider && row.models.some((m) => m.model === value.model))
	)
		return child;
	return cloneElement(child, {
		footer: (
			<InlineChoice fallback={footer}>
				<Picker models={models} value={value} onChange={onChange} picker={ref ?? null} />
			</InlineChoice>
		),
	});
}
export function Column({ children }: TranscriptColumnProps) {
	let content = children;
	if (
		isValidElement<{ "data-coding-start-composer"?: string; children?: ReactNode }>(children) &&
		children.type === "div" &&
		children.props["data-coding-start-composer"] !== undefined
	) {
		const parts = children.props.children;
		if (Array.isArray(parts)) content = cloneElement(children, {}, ...parts.map(withPicker));
	}
	return (
		<div data-dc-column="">
			<div>{content}</div>
		</div>
	);
}

/** Each picker mounts in its own controls, including when panes coexist. */
export function InlineChoice({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
	const marker = useRef<HTMLSpanElement>(null);
	const [controls, place] = useState<Element | null>(null);
	useLayoutEffect(() => {
		const panel = marker.current?.closest("[data-composer]");
		place(panel?.querySelector("[data-composer-field] > :has([data-composer-send], [data-composer-stop])") ?? null);
	}, []);
	return (
		<>
			<span hidden ref={marker} data-dc-anchor="" />
			{controls ? createPortal(<span data-dc-choice="">{children}</span>, controls) : fallback}
		</>
	);
}
