import { Select } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import { useCallback, useRef } from "react";

type Choice<T> = { value: T; label: string };

export function choicesFrom<T extends string>(labels: Record<T, string>): Choice<T>[] {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

type DropdownProps<T extends string | number> = {
  label: string;
  hideLabel?: boolean;
  items: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
};

export function Dropdown<T extends string | number>({
  label,
  hideLabel,
  items,
  value,
  onChange,
}: DropdownProps<T>) {
  // A browser dialog makes content portaled to the body inert. Keep its menus in that dialog.
  const host = useRef<HTMLElement | null>(null);
  const attach = useCallback((trigger: HTMLButtonElement | null) => {
    host.current = trigger?.closest("dialog") ?? trigger?.ownerDocument.body ?? null;
  }, []);

  return (
    <div className="dropdown">
      <Select.Root<T>
        items={items}
        value={value}
        modal={false}
        onValueChange={(next) => {
          if (next !== null) onChange(next);
        }}
      >
        <Select.Label className={hideLabel ? "sr-only" : "dropdown-label"}>{label}</Select.Label>
        <Select.Trigger className="dropdown-trigger" ref={attach} type="button">
          <Select.Value className="dropdown-value" />
          <Select.Icon className="dropdown-icon">
            <ChevronDown size={18} strokeWidth={2} aria-hidden="true" />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal container={host}>
          <Select.Positioner
            className="dropdown-positioner"
            positionMethod="fixed"
            align="start"
            alignItemWithTrigger={false}
            sideOffset={6}
            collisionPadding={10}
          >
            <Select.Popup className="dropdown-popup">
              <Select.List className="dropdown-options">
                {items.map((item) => (
                  <Select.Item
                    key={item.value}
                    value={item.value}
                    label={item.label}
                    className="dropdown-option"
                  >
                    <Select.ItemText>{item.label}</Select.ItemText>
                    <Select.ItemIndicator className="dropdown-mark">
                      <Check size={17} strokeWidth={2.4} aria-hidden="true" />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}
