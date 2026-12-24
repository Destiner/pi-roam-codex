import { CheckIcon } from "@earendil-works/pi-roam/v1/web";
import type { ComponentPropsWithRef, ReactNode } from "react";

type RadioChoiceProps = Omit<ComponentPropsWithRef<"label">, "onChange" | "children"> & {
	name: string;
	checked: boolean;
	onChange: () => void;
	children: ReactNode;
};

/** Forward label props and ref so a tooltip can use the row itself as its trigger. */
export function RadioChoice({ name, checked, onChange, children, ...label }: RadioChoiceProps) {
	return (
		<label {...label}>
			<input type="radio" name={name} checked={checked} onChange={onChange} />
			{children}
			<CheckIcon />
		</label>
	);
}
