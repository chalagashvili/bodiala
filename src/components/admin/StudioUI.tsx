import { useEffect, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, ChevronLeft, ChevronRight, CircleAlert, Search, X } from "lucide-react";

export function StudioDialog({
  title,
  children,
  onClose,
  kind = "",
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  kind?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    if (matchMedia("(pointer:coarse)").matches) el.focus();
    return () => el.close();
  }, []);
  return (
    <dialog
      className={"studio-dialog " + kind}
      ref={dialog}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (
          e.target === e.currentTarget &&
          !dialog.current?.querySelector('.dropdown-trigger[aria-expanded="true"]')
        )
          onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sd-body">
        <div className="sd-heading">
          <h2>{title}</h2>
          <button type="button" className="st-icon" aria-label="დახურვა" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function ConfirmDelete({
  name,
  close,
  remove,
}: {
  name: string;
  close: () => void;
  remove: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return (
    <StudioDialog
      title="ნამდვილად გინდა წაშლა?"
      kind="sd-confirm"
      onClose={() => {
        if (!busy) close();
      }}
    >
      <p>„{name}“ სამუდამოდ წაიშლება.</p>
      {error && <p role="alert">წაშლა ვერ მოხერხდა. სცადე ხელახლა.</p>}
      <div className="sd-actions">
        <button className="st-btn" disabled={busy} onClick={close}>
          გაუქმება
        </button>
        <button
          className="st-btn danger"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await remove();
              close();
            } catch {
              setError(true);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "იშლება…" : "წაშლა"}
        </button>
      </div>
    </StudioDialog>
  );
}

export function SearchBox({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (s: string) => void;
  label: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="st-search">
      <Search size={18} />
      <input
        ref={ref}
        type="search"
        placeholder={label}
        aria-label={label}
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button
          type="button"
          aria-label="ძიების გასუფთავება"
          className="st-icon"
          onClick={() => {
            onChange("");
            ref.current?.focus();
          }}
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}

export function Tabs<T extends string>({
  value,
  onChange,
  items,
}: {
  value: T;
  onChange: (next: T) => void;
  items: [T, string, number][];
}) {
  return (
    <div className="st-tabs">
      {items.map(([id, label, n]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>
          {label}
          <span>{n}</span>
        </button>
      ))}
    </div>
  );
}

export function Empty({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="st-empty">
      <h2>{title}</h2>
      <p>{description}</p>
      {children}
    </div>
  );
}
export const pageSize = 15;
export function Pager({
  count,
  current,
  onChange,
}: {
  count: number;
  current: number;
  onChange: (page: number) => void;
}) {
  if (!count) return null;
  return (
    <div className="st-pager">
      <span aria-live="polite">
        {current * pageSize + 1}–{Math.min(count, (current + 1) * pageSize)} / {count}
      </span>
      {count > pageSize && (
        <>
          <button
            type="button"
            className="st-icon"
            disabled={!current}
            onClick={() => onChange(current - 1)}
            aria-label="წინა გვერდი"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            className="st-icon"
            disabled={(current + 1) * pageSize >= count}
            onClick={() => onChange(current + 1)}
            aria-label="შემდეგი გვერდი"
          >
            <ChevronRight size={18} />
          </button>
        </>
      )}
    </div>
  );
}

export type Notify = (message: string, error?: boolean) => void;
export function Notice({ message, error, close }: { message: string; error: boolean; close: () => void }) {
  const [hover, setHover] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [focus, setFocus] = useState(false);
  const remaining = useRef(4000);
  const handler = useRef(close);
  handler.current = close;
  useEffect(() => {
    const update = () => setHidden(document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  useEffect(() => {
    if (hover || hidden || focus || error) return;
    const start = performance.now();
    const timer = setTimeout(() => handler.current(), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current -= performance.now() - start;
    };
  }, [hover, hidden, focus, error]);
  return (
    <div
      className="studio-notice"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={() => setFocus(false)}
    >
      {error ? <CircleAlert size={18} /> : <CheckCircle2 size={18} />}
      <span role={error ? "alert" : "status"}>{message}</span>
      <button className="st-icon" aria-label="დახურვა" onClick={close}>
        <X size={17} />
      </button>
    </div>
  );
}
