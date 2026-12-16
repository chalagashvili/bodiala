import { Photo } from "@/components/ui/Photo";
import { quote } from "@/lib/pricing";
import { lazy, Suspense, useState, useEffect, useRef } from "react";
import { MessageCircle, Send } from "lucide-react";
import { Modal } from "./Modal";
import type { PublicSettings as AgencySettings, AiSearchResponse } from "@/types/tour";
import { formatMoney, useClientPrefs } from "@/lib/clientStore";
import { cover } from "@/lib/i18n";

const AgencyChat = lazy(() => import("./AgencyChat"));
export function ConciergeWidget({ settings }: { settings: AgencySettings }) {
  const { lang, currency } = useClientPrefs();
  const ka = lang === "ka";
  const [open, setOpen] = useState(false);
  const [chat, setChat] = useState(false);
  const [quiz, setQuiz] = useState(false);
  const [answers, setAnswers] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [history, setHistory] = useState<AiSearchResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const messages = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const toggle = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!document.querySelector("dialog[open]") || open) setOpen(!open);
      }
    };
    const show = (event: Event) => {
      setChat(event.type === "bodiala:open-chat");
      setOpen(true);
    };
    window.addEventListener("bodiala:open-chat", show);
    window.addEventListener("bodiala:open-concierge", show);
    window.addEventListener("keydown", toggle);
    return () => {
      window.removeEventListener("keydown", toggle);
      window.removeEventListener("bodiala:open-chat", show);
      window.removeEventListener("bodiala:open-concierge", show);
    };
  }, [open]);
  useEffect(() => {
    if (messages.current) messages.current.scrollTop = messages.current.scrollHeight;
  }, [history, open, loading, quiz]);
  async function ask(q: string) {
    if (!q.trim() || loading) return;
    setLoading(true);
    setError(false);
    try {
      const r = await fetch("/api/ai-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q.trim() }),
      });
      if (!r.ok) throw Error();
      const reply = (await r.json()) as AiSearchResponse;
      setHistory((h) => [...h, reply]);
      setQuery("");
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }
  const questions = ka
    ? [
        ["ვინ მიდიხართ?", "4 მეგობარი", "2 უფროსი", "ოჯახი ბავშვებთან ერთად", "მარტო"],
        [
          "სად ისურვებდი დასვენებას?",
          "ზღვის სანაპიროზე",
          "ევროპაში მატარებლით",
          "პარიზის დისნეილენდში",
          "ევროპაში 4 დღით",
        ],
        [
          "საიდან მიფრინავ და რამდენს დახარჯავ?",
          "ქუთაისიდან 1 300 ლარამდე",
          "ქუთაისიდან 1 800 ლარამდე",
          "თბილისიდან 3 200 ლარამდე",
          "თბილისიდან, ბიუჯეტი შეუზღუდავია",
        ],
      ]
    : [
        ["Who’s traveling?", "4 friends", "2 adults", "Family with children", "Solo"],
        ["What kind of trip?", "Beach resort", "Europe by train", "Paris and Disneyland", "4 days in Europe"],
        [
          "Departure and budget?",
          "Kutaisi under 1,300 GEL",
          "Kutaisi under 1,800 GEL",
          "Tbilisi under 3,200 GEL",
          "Tbilisi, any budget",
        ],
      ];
  const step = questions[answers.length];
  const title = ka ? "ტურის შერჩევა" : "Trip finder";
  return (
    <>
      <button
        className="chat-trigger print:hidden"
        onClick={() => setOpen(true)}
        aria-label={ka ? "ტურის შერჩევა ან შეტყობინების გაგზავნა" : "Find a trip or message the agency"}
        title={title}
      >
        <MessageCircle size={25} />
      </button>
      {open && (
        <Modal
          className="concierge"
          title={chat ? (ka ? "მიმოწერა სააგენტოსთან" : "Message the agency") : title}
          close={() => setOpen(false)}
        >
          <div className="stack">
            <div className="choices">
              <button
                aria-pressed={!quiz && !chat}
                onClick={() => {
                  setQuiz(false);
                  setChat(false);
                }}
              >
                {ka ? "ძიება" : "Search"}
              </button>
              <button
                aria-pressed={quiz}
                onClick={() => {
                  setAnswers([]);
                  setChat(false);
                  setQuiz(true);
                }}
              >
                {ka ? "3 კითხვა" : "Quiz"}
              </button>
              <button
                aria-pressed={chat}
                onClick={() => {
                  setChat(true);
                  setQuiz(false);
                }}
              >
                {ka ? "მოგვწერე" : "Message us"}
              </button>
            </div>
            {chat ? (
              <Suspense fallback={<p role="status">{ka ? "იტვირთება…" : "Loading…"}</p>}>
                <AgencyChat ka={ka} />
              </Suspense>
            ) : quiz ? (
              <>
                <strong>
                  {answers.length + 1} / 3 · {step[0]}
                </strong>
                <div className="quiz choices">
                  {step.slice(1).map((option) => (
                    <button
                      key={option}
                      onClick={() => {
                        const next = [...answers, option];
                        if (next.length === 3) {
                          setQuiz(false);
                          setAnswers([]);
                          void ask(next.join(", "));
                        } else setAnswers(next);
                      }}
                    >
                      {option}
                    </button>
                  ))}
                </div>
                {answers.length > 0 && (
                  <button className="quiet" onClick={() => setAnswers(answers.slice(0, -1))}>
                    {ka ? "უკან" : "Back"}
                  </button>
                )}
              </>
            ) : (
              <>
                <div className="messages" aria-live="polite" ref={messages}>
                  <p>
                    {ka
                      ? "გამარჯობა! სად გინდა წასვლა და რა ბიუჯეტი გაქვს?"
                      : "Where would you like to go and what’s your budget?"}
                  </p>
                  {!history.length && (
                    <div className="choices">
                      {(ka
                        ? ["ვენა 600 ლარამდე", "ზღვა თბილისიდან", "იტალია აპრილში"]
                        : ["Vienna under 600 GEL", "Beach from Tbilisi", "Italy in April"]
                      ).map((q) => (
                        <button key={q} onClick={() => void ask(q)}>
                          {q}
                        </button>
                      ))}
                    </div>
                  )}
                  {history.map((message, i) => (
                    <div key={i}>
                      <p className="chat-query">{message.query}</p>
                      {message.results.length === 0 && (
                        <p>
                          {ka
                            ? "შესაბამისი ტური ვერ მოიძებნა. სცადე სხვა თარიღი ან მოგვწერე WhatsApp-ზე."
                            : "No matches. Try another date or ask us on WhatsApp."}
                        </p>
                      )}
                      {message.results.slice(0, 3).map(({ tour: t }) => (
                        <div className="saved-row" key={t.id}>
                          <a href={`/tours/${t.slug}`}>
                            <Photo sizes="80px" src={cover(t)} alt="" width="72" height="60" />
                            <span>
                              {ka ? t.titleKa : t.titleEn}
                              <small>{formatMoney(quote(t, "friends4").perPerson, currency, settings)}</small>
                            </span>
                          </a>
                        </div>
                      ))}
                      <a className="inline-link" href={`/explore?q=${encodeURIComponent(message.query)}`}>
                        {ka ? "ძიების შედეგები" : "View search"}
                      </a>
                    </div>
                  ))}
                  {loading && <p>{ka ? "ვეძებ…" : "Searching…"}</p>}
                  {error && (
                    <p>{ka ? "ძიება ვერ მოხერხდა. სცადე ხელახლა." : "Search failed. Please try again."}</p>
                  )}
                </div>
                <form
                  className="chat-input"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void ask(query);
                  }}
                >
                  <input
                    aria-label={title}
                    required
                    maxLength={400}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={ka ? "აღწერე სასურველი ტური" : "Describe your trip"}
                  />
                  <button className="action" disabled={loading} aria-label={ka ? "გაგზავნა" : "Send"}>
                    <Send size={18} />
                  </button>
                </form>
              </>
            )}
            <a className="quiet" href={`https://wa.me/${settings.whatsappPhone.replace(/\D/g, "")}`}>
              {ka ? "მიწერე მარიამს WhatsApp-ზე" : "Chat with Mariami on WhatsApp"}
            </a>
          </div>
        </Modal>
      )}
    </>
  );
}
