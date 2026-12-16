import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import {
  ArrowUpRight,
  Download,
  Mail,
  MailOpen,
  MessageCircle,
  Phone,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Star,
  Trash2,
} from "lucide-react";
import { Dropdown, choicesFrom } from "@/components/ui/Dropdown";
import { isChatOpen } from "@/lib/chat";
import { groupNames } from "@/lib/i18n";
import type { Lead, Tour } from "@/types/tour";
import { activity, date, exportCsv, isUnread, matches, money, sourceLabels, statuses } from "./studio";
import {
  ConfirmDelete,
  Empty,
  Pager,
  pageSize,
  SearchBox,
  StudioDialog,
  Tabs,
  type Notify,
} from "./StudioUI";
import type { InboxState, LeadChange } from "./useInbox";

const orderLabels = {
  latest: "უახლესი",
  oldest: "ჯერ ძველი",
  high: "მაღალი თანხა",
  low: "დაბალი თანხა",
  name: "სახელით (ა–ჰ)",
};
type Scope = "all" | "unread" | "starred";
const summarize = (l: Lead) => l.messages?.at(-1)?.text || l.notes || l.tourTitle;
function download(rows: Lead[]) {
  exportCsv("inbox", [
    [
      "ID",
      "სტატუსი",
      "წყარო",
      "სახელი",
      "ტელეფონი",
      "ელფოსტა",
      "ტური",
      "ჯგუფი",
      "თვე",
      "სასტუმრო",
      "თანხა (₾)",
      "განვადება",
      "შეტყობინება",
      "შიდა ჩანაწერი",
      "თარიღი",
      "ბოლო აქტივობა",
    ],
    ...rows.map((l) => [
      l.id,
      statuses[l.status],
      sourceLabels[l.source],
      l.customerName,
      l.phone,
      l.email,
      l.tourTitle,
      l.source === "message" ? "" : groupNames.ka[l.travelerMode],
      l.preferredMonth,
      l.hotelTier,
      l.estimatedTotalGel,
      l.installmentBank ? [l.installmentBank, l.installmentMonths].join(" ") : "",
      [l.notes, ...(l.messages ?? []).map((m) => m.author + " · " + m.text)].join("\n"),
      l.operatorNotes,
      l.createdAt,
      activity(l),
    ]),
  ]);
}
type Props = { inbox: InboxState; notify: Notify; tours: Tour[] };
export function InboxPanel({ inbox, notify, tours }: Props) {
  const { leads, refresh, refreshing } = inbox;
  const [selected, setSelected] = useState("");
  const [search, setSearch] = useState("");
  const [show, setShow] = useState(false);
  const [status, setStatus] = useState("");
  const [source, setSource] = useState("");
  const [sort, setSort] = useState<keyof typeof orderLabels>("latest");
  const [scope, setScope] = useState<Scope>("all");
  const [page, setPage] = useState(0);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const count = [source, status, start, end].filter(Boolean).length;
  function clear() {
    setPage(0);
    setSource("");
    setStatus("");
    setStart("");
    setEnd("");
  }
  const filtered = leads.filter((l) => {
    const searchable = [
      l.customerName,
      l.tourTitle,
      l.phone,
      l.email,
      l.operatorNotes,
      l.notes,
      l.hotelTier,
      ...(l.messages ?? []).map((m) => m.text),
    ];
    const digits = search.replace(/\D/g, "");
    return (
      (!source || source === l.source) &&
      (!status || status === l.status) &&
      (!start || Date.parse(activity(l)) >= Date.parse(start + "T00:00:00+04:00")) &&
      (!end || Date.parse(activity(l)) <= Date.parse(end + "T23:59:59.999+04:00")) &&
      (matches(search, ...searchable) ||
        (!!digits && /^[+\s0-9()-]+$/.test(search) && l.phone.replace(/\D/g, "").includes(digits)))
    );
  });
  const shown = filtered
    .filter((l) => scope === "all" || (scope === "unread" ? isUnread(l) : l.starred))
    .sort((a, b) => {
      if (sort === "high") return b.estimatedTotalGel - a.estimatedTotalGel;
      if (sort === "low") return a.estimatedTotalGel - b.estimatedTotalGel;
      if (sort === "name") return a.customerName.localeCompare(b.customerName, "ka");
      return (Date.parse(activity(b)) - Date.parse(activity(a))) * (sort === "latest" ? 1 : -1);
    });
  const current = Math.max(0, Math.min(page, Math.ceil(shown.length / pageSize) - 1));
  const lead = leads.find((l) => l.id === selected);
  return (
    <>
      <div className="st-title">
        <h1>შეტყობინებები</h1>
        <div className="st-actions">
          <button className="st-btn" onClick={() => refresh(true)} disabled={refreshing || inbox.busy}>
            <RefreshCw size={16} className={refreshing ? "st-spin" : ""} />
            განახლება
          </button>
          <button className="st-btn" disabled={!shown.length} onClick={() => download(shown)}>
            <Download size={16} />
            CSV
          </button>
        </div>
      </div>
      <Tabs<Scope>
        value={scope}
        onChange={(v) => {
          setScope(v);
          setPage(0);
        }}
        items={[
          ["all", "ყველა", filtered.length],
          ["unread", "წაუკითხავი", filtered.filter(isUnread).length],
          ["starred", "მონიშნული", filtered.filter((l) => l.starred).length],
        ]}
      />
      <div className="st-tools">
        <SearchBox
          label="სახელი, ნომერი ან ტექსტი"
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(0);
          }}
        />
        <button className="st-btn st-filter" aria-expanded={show} onClick={() => setShow(!show)}>
          <SlidersHorizontal size={16} />
          ფილტრი{count > 0 && " · " + count}
        </button>
        <Dropdown
          label="შეტყობინებების დალაგება"
          hideLabel
          value={sort}
          onChange={(v) => {
            setSort(v);
            setPage(0);
          }}
          items={choicesFrom(orderLabels)}
        />
      </div>
      {show && (
        <div className="st-filter-panel">
          <Dropdown
            label="სტატუსი"
            value={status}
            onChange={(v) => {
              setStatus(v);
              setPage(0);
            }}
            items={choicesFrom({ "": "ყველა სტატუსი", ...statuses })}
          />
          <Dropdown
            label="წყარო"
            value={source}
            onChange={(v) => {
              setSource(v);
              setPage(0);
            }}
            items={choicesFrom({ "": "ყველა წყარო", ...sourceLabels })}
          />
          <label>
            პერიოდის დასაწყისი
            <input
              type="date"
              value={start}
              max={end}
              onChange={(e) => {
                setStart(e.target.value);
                setPage(0);
              }}
            />
          </label>
          <label>
            პერიოდის დასასრული
            <input
              type="date"
              value={end}
              min={start}
              onChange={(e) => {
                setEnd(e.target.value);
                setPage(0);
              }}
            />
          </label>
        </div>
      )}
      {count > 0 && (
        <button className="st-reset" onClick={clear}>
          ფილტრების გასუფთავება
        </button>
      )}
      <div className="st-list">
        {shown.slice(current * pageSize, (current + 1) * pageSize).map((l) => (
          <article className="st-thread" data-unread={isUnread(l)} key={l.id}>
            <button
              aria-label="მონიშვნა"
              disabled={inbox.busy}
              aria-pressed={!!l.starred}
              onClick={() =>
                inbox.change(l.id, { starred: !l.starred }).catch(() => notify("მონიშვნა ვერ მოხერხდა", true))
              }
              className="st-icon st-star"
            >
              <Star size={17} fill={l.starred ? "currentColor" : "none"} />
            </button>
            <button className="st-open" onClick={() => setSelected(l.id)}>
              <span className="st-author">
                <strong>
                  {isUnread(l) && <i aria-label="წაუკითხავი" />}
                  {l.customerName}
                </strong>
                <small>{sourceLabels[l.source]}</small>
              </span>
              <span className="st-excerpt">
                <strong>{l.tourTitle}</strong>
                <small>{summarize(l)}</small>
              </span>
              <span className="st-badge" data-status={l.status}>
                {statuses[l.status]}
              </span>
              <time dateTime={activity(l)}>{date(activity(l))}</time>
            </button>
          </article>
        ))}
        {!shown.length && (
          <Empty
            title={leads.length ? "შეტყობინება ვერ მოიძებნა" : "ჯერ შეტყობინებები არ გაქვს"}
            description={
              leads.length
                ? "შეცვალე საძიებო სიტყვა ან ფილტრები."
                : "აქ გამოჩნდება სტუმრების კითხვები, ჯავშნის მოთხოვნები და ინდივიდუალური ტურების განაცხადები."
            }
          >
            {leads.length > 0 && (
              <button
                onClick={() => {
                  clear();
                  setSearch("");
                  setScope("all");
                }}
                className="st-btn"
              >
                ყველას ჩვენება
              </button>
            )}
          </Empty>
        )}
      </div>
      <div className="st-list-footer">
        <span>
          {shown.some((l) => l.source === "booking" && l.status !== "archived") && (
            <>
              ჯავშნების ჯამი ·{" "}
              {money(
                shown.reduce(
                  (sum, l) =>
                    sum + (l.source === "booking" && l.status !== "archived" ? l.estimatedTotalGel : 0),
                  0,
                ),
              )}
            </>
          )}
        </span>
        <Pager
          count={shown.length}
          current={current}
          onChange={(p) => {
            setPage(p);
            window.scrollTo(0, 0);
          }}
        />
      </div>
      {lead && (
        <Thread
          key={lead.id}
          lead={lead}
          tours={tours}
          inbox={inbox}
          close={() => setSelected("")}
          notify={notify}
        />
      )}
    </>
  );
}

function Thread({ lead: l, tours, inbox, close, notify }: Props & { lead: Lead; close: () => void }) {
  const { change, busy } = inbox;
  const [note, setNote] = useState(l.operatorNotes || "");
  const [draft, setDraft] = useState("");
  const [alert, setAlert] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [pending, setPending] = useState("");
  const messageList = useRef<HTMLDivElement>(null);
  const tour = tours.find((t) => t.id === l.tourId);
  const phone = l.phone.replace(/\D/g, "");
  const email = /^[^\s@?]+@[^\s@?]+$/.test(l.email) ? l.email : "";
  const chat = l.source === "message";
  const expired = !isChatOpen(l);
  const dirty = note !== (l.operatorNotes || "") || !!draft.trim();
  function dismiss() {
    if (!busy) {
      if (dirty) setDiscard(true);
      else close();
    }
  }
  async function update(patch: LeadChange, kind: string) {
    setAlert("");
    setPending(kind);
    try {
      await change(l.id, patch);
      return true;
    } catch {
      setAlert("ცვლილება ვერ შეინახა. სცადე ხელახლა.");
      return false;
    } finally {
      setPending("");
    }
  }
  useEffect(() => {
    if (isUnread(l) && !document.hidden) void update({ read: true }, "read");
    const list = messageList.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [l.id, l.lastMessageAt]);
  function submit(e: SyntheticEvent, reply: boolean) {
    e.preventDefault();
    if (busy) return;
    if (reply) {
      if (draft.trim())
        void update({ text: draft.trim() }, "reply").then((ok) => {
          if (ok) setDraft("");
        });
    } else void update({ operatorNotes: note }, "notes");
  }
  return (
    <StudioDialog title={l.customerName} kind="sd-thread" onClose={dismiss}>
      <div
        className="st-message"
        onKeyDown={(e) => {
          if (
            e.key === "Enter" &&
            (e.ctrlKey || e.metaKey) &&
            !e.nativeEvent.isComposing &&
            e.target instanceof HTMLTextAreaElement
          )
            e.target.form?.requestSubmit();
        }}
      >
        <div className="st-split">
          <span>
            {sourceLabels[l.source]} · {date(l.createdAt)}
          </span>
          <button
            disabled={busy}
            className="st-icon st-star"
            aria-pressed={!!l.starred}
            aria-label="მონიშვნა"
            onClick={() => update({ starred: !l.starred }, "star")}
          >
            <Star size={18} fill={l.starred ? "currentColor" : "none"} />
          </button>
        </div>
        <div className="st-contact">
          <a className="st-btn" href={"tel:" + l.phone.replace(/[^+\d]/g, "")}>
            <Phone size={16} />
            {l.phone}
          </a>
          {phone && (
            <a
              className="st-btn"
              target="_blank"
              rel="noopener noreferrer"
              href={"https://wa.me/" + (phone.length === 9 ? "995" : "") + phone}
            >
              <MessageCircle size={16} />
              WhatsApp
            </a>
          )}
          {email && (
            <a className="st-btn" href={"mailto:" + email}>
              <Mail size={16} />
              {email}
            </a>
          )}
        </div>
        {chat ? (
          <div>
            <div className="st-history" ref={messageList} role="log">
              {[{ author: "visitor", text: l.notes, at: l.createdAt }, ...(l.messages ?? [])].map((m, i) => (
                <div key={i} data-from={m.author}>
                  <p>{m.text}</p>
                  <time>{date(m.at)}</time>
                </div>
              ))}
            </div>
            {expired ? (
              <p className="st-sub">
                {l.chatClosedAt ? "სტუმარმა მიმოწერა დახურა." : "მიმოწერის ვადა ამოიწურა."} დაუკავშირდი
                სტუმარს ტელეფონით.
              </p>
            ) : (
              <form onSubmit={(e) => submit(e, true)} className="st-reply">
                <textarea
                  aria-label="პასუხი სტუმარს"
                  rows={2}
                  maxLength={1000}
                  placeholder="უპასუხე სტუმარს…"
                  value={draft}
                  disabled={pending === "reply"}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <button
                  className="st-btn primary"
                  aria-label="პასუხის გაგზავნა"
                  disabled={busy || !draft.trim()}
                >
                  <Send size={17} />
                </button>
              </form>
            )}
          </div>
        ) : (
          <div className="st-brief">
            <h3>{l.tourTitle}</h3>
            {l.notes && <p>{l.notes}</p>}
            <dl>
              <dt>მგზავრები</dt>
              <dd>{groupNames.ka[l.travelerMode]}</dd>
              {l.preferredMonth && (
                <>
                  <dt>თარიღი</dt>
                  <dd>{l.preferredMonth}</dd>
                </>
              )}
              {l.hotelTier && (
                <>
                  <dt>სასტუმრო</dt>
                  <dd>{l.hotelTier}</dd>
                </>
              )}
              {!!l.estimatedTotalGel && (
                <>
                  <dt>{l.source === "booking" ? "ჯამი" : "ბიუჯეტი"}</dt>
                  <dd>{money(l.estimatedTotalGel)}</dd>
                </>
              )}
              {l.installmentBank && (
                <>
                  <dt>განვადება</dt>
                  <dd>
                    {l.installmentBank} · {l.installmentMonths} თვე
                  </dd>
                </>
              )}
            </dl>
            {tour?.status === "published" && (
              <a href={"/tours/" + tour.slug} target="_blank" rel="noopener">
                ტურის ნახვა <ArrowUpRight size={15} />
              </a>
            )}
          </div>
        )}
        {alert && <p role="alert">{alert}</p>}
        <fieldset disabled={busy}>
          <Dropdown
            label="სტატუსი"
            value={l.status}
            items={choicesFrom(statuses)}
            onChange={(status) => update({ status }, "status")}
          />
        </fieldset>
        <form className="st-note" onSubmit={(e) => submit(e, false)}>
          <label>
            შიდა ჩანაწერი <span>· მხოლოდ სააგენტოსთვის</span>
            <textarea
              rows={3}
              maxLength={4000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="დაამატე ჩანაწერი…"
            />
          </label>
          <button className="st-btn" disabled={busy || note === (l.operatorNotes || "")}>
            {pending === "notes" ? "ინახება…" : "ჩანაწერის შენახვა"}
          </button>
        </form>
        <div className="st-split">
          <button
            className="st-btn"
            disabled={busy || dirty}
            onClick={async () => {
              if (await update({ read: isUnread(l) }, "read")) close();
            }}
          >
            {isUnread(l) ? <MailOpen size={16} /> : <Mail size={16} />}
            {isUnread(l) ? "წაკითხულად მონიშვნა" : "წაუკითხავად მონიშვნა"}
          </button>
          <button
            className="st-icon st-red"
            aria-label="შეტყობინების წაშლა"
            disabled={busy}
            onClick={() => setDeleting(true)}
          >
            <Trash2 size={17} />
          </button>
        </div>
      </div>
      {deleting && (
        <ConfirmDelete
          name={l.customerName + " · " + l.tourTitle}
          close={() => setDeleting(false)}
          remove={async () => {
            await change(l.id, null);
            close();
            notify("შეტყობინება წაიშალა");
          }}
        />
      )}
      {discard && (
        <StudioDialog title="დახურვა შენახვის გარეშე?" kind="sd-confirm" onClose={() => setDiscard(false)}>
          <p>დაუმთავრებელი ტექსტი დაიკარგება.</p>
          <div className="sd-actions">
            <button className="st-btn" onClick={() => setDiscard(false)}>
              გაგრძელება
            </button>
            <button className="st-btn danger" onClick={close}>
              დახურვა
            </button>
          </div>
        </StudioDialog>
      )}
    </StudioDialog>
  );
}
