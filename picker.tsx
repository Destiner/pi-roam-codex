// A single session trigger over the existing choice and setter. No second source of model state.
import { Tooltip } from "@earendil-works/elanor-react";
import { type ModelChoice, THINKING_LEVELS } from "@earendil-works/pi-roam/v1/harness";
import type { ProviderRows } from "@earendil-works/pi-roam/v1/providers";
import { CheckIcon, KeyboardArrowDownIcon, Popover, usePopup, useRegistry } from "@earendil-works/pi-roam/v1/web";
import type { ModelPickerHandle } from "@earendil-works/pi-roam/v1/web/providers";
import {
	isValidElement,
	type ReactNode,
	type Ref,
	useId,
	useImperativeHandle,
	useLayoutEffect,
	useRef,
	useState,
} from "react";

import { ModelPreferences } from "./contract.web.ts";
import { Hint, HintPopup } from "./hint.tsx";

type Data = {
	models: readonly ProviderRows[];
	value: ModelChoice | null;
	onChange: (next: ModelChoice) => void;
	picker: Ref<ModelPickerHandle>;
};
const labels: Record<ModelChoice["thinking"], string> = {
	off: "Off",
	minimal: "Minimal",
	low: "Low",
	medium: "Medium",
	high: "High",
	xhigh: "Extra high",
	max: "Max",
};

/** Pi 1.10 passes a FooterPicker element here. Leave new shapes, loading, read-only and add-provider flows native. */
export function SessionPicker({ native }: { native: ReactNode }) {
	if (!isValidElement<Partial<Data>>(native)) return native;
	const { models, value, onChange, picker } = native.props;
	if (
		!Array.isArray(models) ||
		!models.some((row) => row.models?.length) ||
		value === undefined ||
		typeof onChange !== "function" ||
		!picker
	)
		return native;
	return <Picker models={models} value={value} onChange={onChange} picker={picker} />;
}

/** The model group scrolls separately so the full set of Pi effort choices is accessible in large catalogs. */
export function Picker({ models, value, onChange, picker }: Data) {
	const popup = usePopup();
	const id = useId();
	const selected = models.find((row) => row.provider === value?.provider);
	const info = selected?.models.find((m) => m.model === value?.model);
	const preferences = useRegistry(ModelPreferences);
	const label = preferences?.find(
		(item) => item.providerName === selected?.providerName && item.model === info?.model,
	);
	const name = label?.name || info?.name || value?.model || "Choose model";
	// An unavailable model still has a saved effort. Match Pi's levelsShown:
	// hide it only for a model known not to reason. Pi renders the warning.
	const effort = value && (info === undefined || info.reasoning) ? labels[value.thinking] : null;
	useImperativeHandle(picker, () => ({ open: () => popup.onOpenChange(true) }), [popup]);
	return (
		<Popover.Root popup={popup}>
			<Hint text={[selected?.name, name, effort].filter(Boolean).join(" · ")}>
				<Popover.Trigger data-dc-trigger="" aria-label={`Model: ${name}${effort ? `, effort: ${effort}` : ""}`}>
					<span>{name}</span>
					{effort && <span>{effort}</span>}
					<KeyboardArrowDownIcon size={13} />
				</Popover.Trigger>
			</Hint>
			<Popover.Portal>
				<Popover.Positioner align="end" side="top" sideOffset={7}>
					<Popover.Popup
						data-dc-popup=""
						initialFocus={window.matchMedia("(pointer: coarse)").matches ? false : undefined}
						aria-label="Model and reasoning effort"
						onKeyDown={(event) => {
							if (event.key === "Enter" && !event.nativeEvent.isComposing) {
								event.preventDefault();
								popup.onOpenChange(false);
							}
							event.stopPropagation();
						}}
					>
						<Catalog id={id} models={models} value={value} onChange={onChange} />
						{value && effort && (
							<fieldset>
								<legend>Reasoning effort</legend>
								{THINKING_LEVELS.map((level, i) => (
									<label key={level}>
										<input
											type="radio"
											name={`${id}-effort`}
											checked={value.thinking === level}
											onChange={() => onChange({ ...value, thinking: level })}
										/>
										<span data-dc-meter="" aria-hidden="true">
											{[1, 2, 3, 4].map((n) => (
												<b
													key={n}
													style={{
														height: 3 * n,
														opacity: n <= Math.ceil((i * 4) / (THINKING_LEVELS.length - 1)) ? 1 : 0.28,
													}}
												/>
											))}
										</span>
										{labels[level]}
										<CheckIcon />
									</label>
								))}
							</fieldset>
						)}
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	);
}

function Catalog({ id, models, value, onChange }: Omit<Data, "picker"> & { id: string }) {
	const [query, search] = useState("");
	const list = useRef<HTMLDivElement>(null);
	// One floating surface for the whole catalog, even with hundreds of models.
	const [tips] = useState(() => Tooltip.createHandle<string>());
	// Only scroll the catalog on open, not the whole conversation or every time a choice changes.
	useLayoutEffect(() => {
		const box = list.current;
		const active = box?.querySelector<HTMLElement>("label:has(input:checked)");
		if (box && active) box.scrollTop = Math.max(0, active.offsetTop - (box.clientHeight - active.offsetHeight) / 2);
	}, []);
	const preferences = useRegistry(ModelPreferences);
	const groups = models.filter((row) => row.models.length);
	const preferred = new Map(preferences?.map((item) => [`${item.providerName}/${item.model}`, item]));
	const terms = query.trim().toLowerCase().split(/\s+/);
	const catalog = groups.map((row) => ({
		...row,
		models: row.models.map((m) => ({ ...m, preference: preferred.get(`${row.providerName}/${m.model}`) })),
	}));
	const shortlist = !query.trim() && catalog.some((row) => row.models.some((m) => m.preference?.favorite));
	const filtered = catalog
		.map((row) => ({
			...row,
			models: row.models.filter((m) => {
				if (shortlist)
					return m.preference?.favorite || (row.provider === value?.provider && m.model === value.model);
				const text = [row.name, row.providerName, m.name, m.model, m.preference?.alias, m.preference?.name]
					.join(" ")
					.toLowerCase();
				return terms.every((t) => text.includes(t));
			}),
		}))
		.filter((row) => row.models.length);
	return (
		<fieldset>
			<legend>Model</legend>
			{(shortlist || query || groups.reduce((n, r) => n + r.models.length, 0) > 6) && (
				<input
					type="search"
					aria-label="Search models"
					placeholder={shortlist ? "Search all models" : "Search models"}
					value={query}
					onChange={(e) => search(e.target.value)}
				/>
			)}
			<div data-dc-models="" ref={list}>
				{filtered.length === 0 && <small>No matching models</small>}
				{filtered.map((row) => (
					<div key={row.provider}>
						{groups.length > 1 && <small>{row.name}</small>}
						{row.models.map((m) => (
							<Tooltip.Trigger
								key={m.model}
								handle={tips}
								payload={`${row.name} · ${m.model}`}
								render={
									<label>
										<input
											type="radio"
											name={`${id}-model`}
											checked={row.provider === value?.provider && value.model === m.model}
											onChange={() =>
												onChange({
													provider: row.provider,
													model: m.model,
													thinking: value?.thinking ?? "medium",
												})
											}
										/>
										<span>{m.preference?.name || m.name || m.model}</span>
										<CheckIcon />
									</label>
								}
							/>
						))}
					</div>
				))}
			</div>
			<Tooltip.Root handle={tips}>{({ payload }) => <HintPopup text={payload} />}</Tooltip.Root>
		</fieldset>
	);
}
