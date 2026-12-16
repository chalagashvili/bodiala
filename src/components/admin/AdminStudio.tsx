import { lazy, Suspense, useEffect, useState } from "react";
import {
  ArrowUpRight,
  Inbox,
  Images,
  Import,
  LogOut,
  Plane,
  Settings2,
  TicketsPlane,
  RefreshCw,
} from "lucide-react";
import type { AgencySettings, DailyPhoto, Lead, Tour } from "@/types/tour";
import { BodialaLogo } from "@/components/brand/BodialaLogo";
import { api, isUnread } from "./studio";
import { Notice, type Notify } from "./StudioUI";
import { useInbox } from "./useInbox";
import { TourManager } from "./TourManager";
import { InboxPanel } from "./InboxPanel";
import { AgencyPanel } from "./AgencyPanel";

const TourEditorModal = lazy(() => import("./TourEditorModal").then((m) => ({ default: m.TourEditorModal })));
const SocialCardGeneratorModal = lazy(() =>
  import("./SocialCardGeneratorModal").then((m) => ({ default: m.SocialCardGeneratorModal })),
);
const NovatourImporterTab = lazy(() =>
  import("./NovatourImporterTab").then((m) => ({ default: m.NovatourImporterTab })),
);

const sections = [
  ["tours", "ტურები", TicketsPlane],
  ["inbox", "შეტყობინებები", Inbox],
  ["import", "Novatour", Import],
  ["photos", "ფოტოები", Images],
  ["settings", "პარამეტრები", Settings2],
] as const;
type Tab = (typeof sections)[number][0];
const parseTab = (value: string | null) => sections.find(([id]) => id === value)?.[0] ?? "tours";
type Props = {
  initialTours: Tour[];
  initialLeads: Lead[];
  initialSettings: AgencySettings;
  initialPhotos: DailyPhoto[];
  initialTab: string | null;
  email: string;
};

export function AdminStudio({
  initialTours,
  initialLeads,
  initialSettings,
  initialPhotos,
  initialTab,
  email,
}: Props) {
  const [tab, setTab] = useState<Tab>(parseTab(initialTab));
  const [tours, setTours] = useState(initialTours);
  const [settings, setSettings] = useState(initialSettings);
  const [photos, setPhotos] = useState(initialPhotos);
  const [editor, setEditor] = useState<Partial<Tour> | null>(null);
  const [social, setSocial] = useState<Tour | null>(null);
  const [notice, setNotice] = useState<{ message: string; error: boolean; id: number } | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const inbox = useInbox(initialLeads, tab === "inbox");
  const unread = inbox.leads.filter(isUnread).length;
  const notify: Notify = (message, error = false) => setNotice({ message, error, id: Date.now() });
  useEffect(() => {
    const restore = () => setTab(parseTab(new URL(location.href).searchParams.get("tab")));
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  useEffect(() => {
    document.title =
      (unread ? `(${unread}) ` : "") + sections.find(([key]) => key === tab)![1] + " · Bodiala";
  }, [tab, unread]);
  function go(next: Tab) {
    if (tab !== next) history.pushState({}, "", next === "tours" ? "/admin" : "/admin?tab=" + next);
    setTab(next);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  async function logout() {
    setLoggingOut(true);
    try {
      const r = await fetch("/api/admin/logout", { method: "POST" });
      if (!r.ok) throw Error();
      location.replace("/admin");
    } catch {
      setLoggingOut(false);
      notify("გასვლა ვერ მოხერხდა. სცადე ხელახლა.", true);
    }
  }
  function putTour(next: Tour) {
    setTours((prev) =>
      prev.some((t) => t.id === next.id) ? prev.map((t) => (t.id === next.id ? next : t)) : [next, ...prev],
    );
  }
  async function saveTour(data: Partial<Tour>) {
    const { tour } = await api<{ tour: Tour }>(
      data.id ? "tours/" + encodeURIComponent(data.id) : "tours",
      data.id ? "PUT" : "POST",
      data,
    );
    putTour(tour);
  }
  const sidebar = (
    <nav aria-label="მართვის პანელი">
      {sections.map(([id, label, Icon]) => (
        <button key={id} aria-current={tab === id ? "page" : undefined} onClick={() => go(id)}>
          <Icon size={19} />
          <span>{label}</span>
          {id === "inbox" && unread > 0 && <b aria-label={unread + " წაუკითხავი"}>{unread}</b>}
        </button>
      ))}
    </nav>
  );
  return (
    <div className="studio">
      <aside className="studio-side">
        <a href="/" aria-label="Bodiala Travel">
          <BodialaLogo variant="light" />
        </a>
        {sidebar}
        <div className="side-end">
          <svg className="side-art" viewBox="0 0 240 142" fill="none" aria-hidden="true">
            {Array.from({ length: 11 }, (_, i) => (
              <path
                key={i}
                d="M-40 96 C 60 -30, 90 163, 169 54 S 279 80, 305 -60"
                transform={`translate(0 ${i * 7})`}
                stroke="currentColor"
                strokeWidth=".65"
              />
            ))}
            <path d="M12 117 Q42 77 104 80 T198 33" stroke="#f7d6b2" strokeDasharray="4 5" />
            <circle cx="14" cy="115" r="4" fill="#ffd2a3" />
            <Plane x={185} y={12} size={23} color="#ffdfbc" strokeWidth={1.6} />
          </svg>
          <a href="/" target="_blank" rel="noopener">
            საიტის ნახვა <ArrowUpRight size={17} />
          </a>
          <div className="studio-account">
            <span title={email}>{email}</span>
            <button title="გასვლა" aria-label="გასვლა" onClick={logout} disabled={loggingOut}>
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      <div className="studio-area">
        <header className="studio-mobile">
          <a href="/" aria-label="Bodiala Travel">
            <BodialaLogo />
          </a>
          <div>
            <a href="/" target="_blank" rel="noopener" className="st-icon" aria-label="საიტის ნახვა">
              <ArrowUpRight size={20} />
            </a>
            <button aria-label="გასვლა" onClick={logout} className="st-icon" disabled={loggingOut}>
              <LogOut size={18} />
            </button>
          </div>
        </header>
        <main className="studio-main">
          {inbox.offline && (
            <div className="st-alert" role="alert">
              შეტყობინებები ვერ განახლდა.
              <button className="st-btn" disabled={inbox.refreshing} onClick={() => inbox.refresh(true)}>
                <RefreshCw size={15} />
                ხელახლა
              </button>
            </div>
          )}
          <Suspense fallback={<p role="status">იტვირთება…</p>}>
            {tab === "tours" && (
              <TourManager
                tours={tours}
                onSave={saveTour}
                onEdit={setEditor}
                onSocial={setSocial}
                onImport={() => go("import")}
                onRemove={(id) => setTours((prev) => prev.filter((t) => t.id !== id))}
                onUpdate={putTour}
                notify={notify}
                settings={settings}
              />
            )}
            {tab === "inbox" && <InboxPanel inbox={inbox} notify={notify} tours={tours} />}
            {tab === "import" && (
              <div className="st-import">
                <NovatourImporterTab
                  defaultMarkup={settings.defaultMarkupGel}
                  onImported={(tour) => {
                    putTour(tour);
                    notify("ტური დაემატა კატალოგს");
                  }}
                  onOpenSocialStudio={setSocial}
                />
              </div>
            )}
            {(tab === "photos" || tab === "settings") && (
              <AgencyPanel
                tab={tab}
                photos={photos}
                setPhotos={setPhotos}
                settings={settings}
                onSave={setSettings}
                notify={notify}
              />
            )}
          </Suspense>
        </main>
      </div>
      <Suspense
        fallback={
          <div role="status" className="studio-notice">
            იტვირთება…
          </div>
        }
      >
        {editor && (
          <TourEditorModal
            tour={editor}
            onClose={() => setEditor(null)}
            onSave={async (data) => {
              await saveTour(data);
              notify("ტური შენახულია");
            }}
          />
        )}
        {social && (
          <SocialCardGeneratorModal tour={social} settings={settings} onClose={() => setSocial(null)} />
        )}
      </Suspense>
      {notice && <Notice key={notice.id} {...notice} close={() => setNotice(null)} />}
    </div>
  );
}
