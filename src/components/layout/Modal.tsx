import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { useClientPrefs } from "@/lib/clientStore";

export function Modal({
  title,
  close,
  children,
  className = "",
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  className?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { lang } = useClientPrefs();
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      className={`modal ${className}`}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="modal-content">
        <header>
          <h2>{title}</h2>
          <button className="icon-btn" onClick={close} aria-label={lang === "ka" ? "დახურვა" : "Close"}>
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
