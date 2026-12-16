import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import { Send } from "lucide-react";
import type { ChatMessage } from "@/types/tour";
import "./agency-chat.css";

export default function AgencyChat({ ka }: { ka: boolean }) {
  const [items, setItems] = useState<ChatMessage[] | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [forget, setForget] = useState(false);
  const history = useRef<HTMLDivElement>(null);
  const generation = useRef(0);
  const chatting = !!items?.length;
  async function sync(method: "GET" | "POST" | "DELETE", body?: object) {
    const id = ++generation.current;
    if (method !== "GET") setBusy(true);
    try {
      const res = await fetch("/api/messages", {
        method,
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: body && JSON.stringify(body),
      });
      if (id !== generation.current) return;
      if (res.status === 410) setItems([]);
      if (!res.ok) throw Error();
      const result = await res.json();
      if (id !== generation.current) return;
      setItems(result.messages);
      if (method !== "GET") {
        setText("");
        setForget(false);
        setError(false);
      }
      if (method === "GET") setError(false);
    } catch {
      if (id === generation.current) setError(true);
    } finally {
      if (method !== "GET") setBusy(false);
    }
  }
  useEffect(() => {
    void sync("GET");
    return () => {
      generation.current++;
    };
  }, []);
  useEffect(() => {
    if (!chatting || busy) return;
    const read = () => {
      if (!document.hidden) void sync("GET");
    };
    const timer = setInterval(read, 6000);
    document.addEventListener("visibilitychange", read);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", read);
    };
  }, [chatting, busy]);
  useEffect(() => {
    if (history.current) history.current.scrollTop = history.current.scrollHeight;
  }, [items?.length]);
  function send(e: SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!text.trim() || busy) return;
    void sync("POST", { ...Object.fromEntries(new FormData(e.currentTarget)), text: text.trim() });
  }
  return (
    <div className="agency-chat">
      {items === null && !error && <p role="status">{ka ? "იტვირთება…" : "Loading…"}</p>}
      {items && (
        <>
          {chatting ? (
            <div className="agency-thread" ref={history} role="log" aria-live="polite">
              {items.map((msg, i) => (
                <div key={i} data-sender={msg.author}>
                  <small>
                    {msg.author === "agency" ? "Bodiala" : ka ? "შენ" : "You"} ·{" "}
                    {new Date(msg.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                  </small>
                  <p>{msg.text}</p>
                </div>
              ))}
            </div>
          ) : (
            <p>
              {ka
                ? "მოგვწერე შენი შეკითხვა. პასუხს აქვე ნახავ, საჭიროების შემთხვევაში კი დაგირეკავთ."
                : "Ask our team a question. We’ll reply here or call you if we need more details."}
            </p>
          )}
          <form onSubmit={send}>
            {!chatting && (
              <>
                <label>
                  {ka ? "სახელი" : "Name"}
                  <input name="name" autoComplete="name" maxLength={120} required pattern=".*\S.*" />
                </label>
                <label>
                  {ka ? "ტელეფონი" : "Phone"}
                  <input
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    required
                    minLength={5}
                    maxLength={40}
                    placeholder="+995 5XX XX XX XX"
                    pattern="(?:[+ .\(\)\-]*[0-9]){5,}[+ .\(\)\-]*"
                  />
                </label>
              </>
            )}
            <label>
              {ka ? "შეტყობინება" : "Message"}
              <textarea
                rows={chatting ? 2 : 4}
                value={text}
                disabled={busy}
                onChange={(e) => setText(e.target.value)}
                required
                maxLength={1000}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing)
                    e.currentTarget.form?.requestSubmit();
                }}
              />
            </label>
            <button className="action" type="submit" disabled={busy || !text.trim()}>
              {busy ? (ka ? "იგზავნება…" : "Sending…") : ka ? "გაგზავნა" : "Send message"}
              <Send size={16} />
            </button>
          </form>
          <small>
            {ka
              ? "მიმოწერა ამ ბრაუზერში 7 დღის განმავლობაში გამოჩნდება."
              : "This conversation stays available in this browser for seven days."}
          </small>
          {chatting &&
            (forget ? (
              <div className="choices">
                <button onClick={() => setForget(false)}>{ka ? "გაუქმება" : "Cancel"}</button>
                <button disabled={busy} onClick={() => sync("DELETE")}>
                  {ka ? "ამ მოწყობილობიდან წაშლა" : "Remove from this device"}
                </button>
              </div>
            ) : (
              <button className="quiet" onClick={() => setForget(true)}>
                {ka ? "მიმოწერის დახურვა" : "End conversation"}
              </button>
            ))}
        </>
      )}
      {error && (
        <p role="alert">
          {ka ? "კავშირი ვერ დამყარდა. სცადე ხელახლა." : "Could not connect. Please try again."}{" "}
          <button
            className="quiet"
            onClick={() => {
              setError(false);
              void sync("GET");
            }}
          >
            {ka ? "განახლება" : "Refresh"}
          </button>
        </p>
      )}
    </div>
  );
}
