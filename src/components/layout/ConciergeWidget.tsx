import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  Compass,
  MessageCircle,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import type {
  AgencySettings,
  AiScoredTour,
  AiSearchResponse,
  Tour,
} from "@/types/tour";
import { formatMoney, useClientPrefs } from "@/lib/clientStore";

interface ConciergeWidgetProps {
  tours: Tour[];
  settings: AgencySettings;
}

interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
  matches?: AiScoredTour[];
}

const STARTER_PROMPTS = [
  { en: "4 friends in Italy under 1,300₾", ka: "4 მეგობარი იტალიაში 1,300₾-მდე" },
  { en: "5★ All-Inclusive beach from Tbilisi", ka: "5★ All-Inclusive ზღვა თბილისიდან" },
  { en: "Paris + Disneyland Family 2+2", ka: "პარიზი + Disneyland ოჯახი 2+2" },
  { en: "Vienna flash deal under 600₾", ka: "ვენა ცხელი აქცია 600₾-მდე" },
];

export function ConciergeWidget({ tours, settings }: ConciergeWidgetProps) {
  const prefs = useClientPrefs();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"chat" | "quiz">("chat");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text:
        prefs.lang === "ka"
          ? "გამარჯობა! მე ვარ Bodiala AI კონსიერჟი — აღწერე შენი სასურველი მოგზაურობა ქართულად ან ინგლისურად, ან გაიარე 10-წამიანი ქვიზი."
          : "Welcome to Bodiala — the agency that never sleeps. Describe your dream escape in Georgian or English, or take our 10-second Escape Quiz!",
    },
  ]);

  // 10-Second Escape Quiz State
  const [quizStep, setQuizStep] = useState<0 | 1 | 2 | 3>(0);
  const [quizGroup, setQuizGroup] = useState("4 friends");
  const [quizVibe, setQuizVibe] = useState("multi-city European trip");
  const [quizMatches, setQuizMatches] = useState<AiScoredTour[]>([]);

  const rates = { eurRate: settings.eurRate, usdRate: settings.usdRate };
  const cleanWa = settings.whatsappPhone.replace(/[^0-9]/g, "");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onOpenEvent = () => {
      setOpen(true);
      setTab("chat");
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("bodiala:open-concierge", onOpenEvent);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("bodiala:open-concierge", onOpenEvent);
    };
  }, []);

  const sendPrompt = async (text: string) => {
    const clean = text.trim();
    if (!clean || loading) return;

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: clean },
    ]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: clean }),
      });
      if (res.ok) {
        const data = (await res.json()) as AiSearchResponse;
        const summary =
          prefs.lang === "ka" ? data.parsedIntent.summaryKa : data.parsedIntent.summaryEn;
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            text: summary,
            matches: data.results.slice(0, 3),
          },
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  const finishQuiz = async (originChoice: string) => {
    setQuizStep(3);
    setLoading(true);
    const composed = `${quizGroup} ${quizVibe} from ${originChoice}`;
    try {
      const res = await fetch("/api/ai-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: composed }),
      });
      if (res.ok) {
        const data = (await res.json()) as AiSearchResponse;
        setQuizMatches(data.results.slice(0, 3));
      } else {
        setQuizMatches(
          tours.slice(0, 3).map((tour) => ({
            tour,
            matchScore: 90,
            matchReasonEn: "Top Pick",
            matchReasonKa: "საუკეთესო არჩევანი",
          }))
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Bottom-Right Concierge Pill */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="print:hidden fixed bottom-20 md:bottom-5 right-4 sm:right-5 z-40 inline-flex items-center gap-2.5 rounded-full bg-[#1A1816] hover:bg-[#DF5A38] text-white pl-3.5 pr-4 py-2.5 shadow-modern-pill border border-white/15 transition-all cursor-pointer group"
        aria-label="Open 24/7 Bodiala AI Concierge"
      >
        <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-[#DF5A38] group-hover:bg-white group-hover:text-[#DF5A38] transition-colors">
          <Sparkles className="w-3.5 h-3.5" />
          <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 border-2 border-[#1A1816]" />
        </span>
        <span className="text-left leading-tight">
          <span className="block text-xs font-bold">
            {prefs.lang === "ka" ? "Bodiala AI კონსიერჟი" : "Bodiala AI Concierge"}
          </span>
          <span className="hidden sm:block font-mono text-[9.5px] text-white/65">
            24/7 · ⌘K · {prefs.lang === "ka" ? "10-წმ ქვიზი" : "10s Escape Quiz"}
          </span>
        </span>
      </button>

      {/* Modal / Drawer */}
      {open && (
        <div
          className="print:hidden fixed inset-0 z-50 bg-[#1A1816]/45 backdrop-blur-sm flex items-end sm:items-center justify-end sm:p-5"
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:w-[460px] h-[85vh] sm:h-[640px] rounded-t-[32px] sm:rounded-[32px] bg-[#FAF7F2] border border-[#1A1816]/10 shadow-modern-dock flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="bg-white px-5 py-4 border-b border-[#1A1816]/8 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#DF5A38] text-white">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div>
                  <div className="font-serif text-xl font-semibold text-[#1A1816] leading-none">
                    Bodiala 24/7 Concierge
                  </div>
                  <div className="font-mono text-[10px] text-emerald-700 font-semibold mt-0.5">
                    ● KA / EN AI · INSTANT MATCH
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F6F2EB] flex items-center justify-center text-[#1A1816] cursor-pointer"
                aria-label="Close Concierge"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="px-5 pt-3 pb-2 bg-white border-b border-[#1A1816]/8 flex gap-2">
              <button
                type="button"
                onClick={() => setTab("chat")}
                className={`flex-1 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  tab === "chat"
                    ? "bg-[#1A1816] text-white"
                    : "bg-[#F6F2EB] text-[#6B6258]"
                }`}
              >
                ✦ {prefs.lang === "ka" ? "AI ჩატი" : "AI Chat Search"}
              </button>
              <button
                type="button"
                onClick={() => setTab("quiz")}
                className={`flex-1 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                  tab === "quiz"
                    ? "bg-[#DF5A38] text-white"
                    : "bg-[#F6F2EB] text-[#6B6258]"
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{prefs.lang === "ka" ? "10-წმ ტურის ქვიზი" : "10s Escape Quiz"}</span>
              </button>
            </div>

            {/* Body */}
            {tab === "chat" ? (
              <>
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`flex flex-col ${
                        m.role === "user" ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-xs sm:text-[13px] leading-relaxed ${
                          m.role === "user"
                            ? "bg-[#1A1816] text-white rounded-br-sm"
                            : "bg-white border border-[#1A1816]/8 text-[#1A1816] shadow-modern-card rounded-bl-sm"
                        }`}
                      >
                        {m.text}
                      </div>

                      {m.matches && m.matches.length > 0 && (
                        <div className="mt-2.5 w-full space-y-2">
                          {m.matches.map((match) => (
                            <a
                              key={match.tour.id}
                              href={`/tours/${match.tour.slug}`}
                              className="flex items-center gap-3 rounded-2xl bg-white p-2.5 border border-[#1A1816]/8 shadow-modern-card hover:border-[#DF5A38] transition-all"
                            >
                              <img
                                src={match.tour.images[0]}
                                alt={match.tour.titleEn}
                                className="w-14 h-14 rounded-xl object-cover shrink-0"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-mono text-[10px] font-bold text-[#DF5A38]">
                                    {match.matchScore}% MATCH · {match.tour.days}D
                                  </span>
                                  <span className="font-mono text-xs font-bold text-[#1A1816] tabular-nums">
                                    {formatMoney(match.tour.pricePerPersonGel, prefs.currency, rates)}
                                  </span>
                                </div>
                                <div className="font-serif text-[16px] font-semibold text-[#1A1816] truncate">
                                  {prefs.lang === "ka"
                                    ? match.tour.titleKa
                                    : match.tour.titleEn}
                                </div>
                              </div>
                              <ArrowRight className="w-3.5 h-3.5 text-[#6B6258] shrink-0" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  {loading && (
                    <div className="text-xs font-mono text-[#6B6258] animate-pulse">
                      Curating matches...
                    </div>
                  )}
                </div>

                {/* Starter Chips + Input */}
                <div className="p-3 bg-white border-t border-[#1A1816]/8 space-y-2.5">
                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {STARTER_PROMPTS.map((sp) => {
                      const label = prefs.lang === "ka" ? sp.ka : sp.en;
                      return (
                        <button
                          key={sp.en}
                          type="button"
                          onClick={() => void sendPrompt(label)}
                          className="shrink-0 rounded-full bg-[#F6F2EB] hover:bg-[#EAE2D4] px-3 py-1 text-[11px] font-medium text-[#1A1816] cursor-pointer"
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void sendPrompt(input);
                    }}
                    className="flex items-center gap-2 rounded-full bg-[#F6F2EB] pl-4 pr-1.5 py-1.5"
                  >
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder={
                        prefs.lang === "ka"
                          ? "მკითხე ნებისმიერი ტური..."
                          : "Ask in Georgian or English..."
                      }
                      className="w-full bg-transparent text-xs sm:text-sm focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-8 h-8 rounded-full bg-[#DF5A38] text-white flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              </>
            ) : (
              /* 10-Second Escape Quiz */
              <div className="flex-1 overflow-y-auto p-5 flex flex-col justify-between">
                {quizStep === 0 && (
                  <div className="space-y-4">
                    <div className="font-mono text-[11px] font-bold text-[#DF5A38]">
                      STEP 1 OF 3 · TRAVEL PARTY
                    </div>
                    <h4 className="font-serif text-2xl font-semibold text-[#1A1816]">
                      {prefs.lang === "ka" ? "ვინ მოგზაურობს?" : "Who is traveling?"}
                    </h4>
                    <div className="grid grid-cols-1 gap-2.5">
                      {[
                        { val: "4 friends", label: "👯‍♀️ 4 Friends Deal (Best Value)" },
                        { val: "2 adults romantic", label: "🥂 2 Adults / Couple Escape" },
                        { val: "family 2+2 with kids", label: "🎡 Family 2 Adults + 2 Kids" },
                        { val: "1 solo traveler", label: "🎒 Solo City Explorer" },
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => {
                            setQuizGroup(opt.val);
                            setQuizStep(1);
                          }}
                          className="p-4 rounded-2xl bg-white border border-[#1A1816]/10 hover:border-[#DF5A38] shadow-modern-card text-left text-sm font-semibold cursor-pointer transition-all"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {quizStep === 1 && (
                  <div className="space-y-4">
                    <div className="font-mono text-[11px] font-bold text-[#DF5A38]">
                      STEP 2 OF 3 · ESCAPE VIBE
                    </div>
                    <h4 className="font-serif text-2xl font-semibold text-[#1A1816]">
                      {prefs.lang === "ka"
                        ? "რა განწყობის ტური გინდა?"
                        : "What atmosphere calls to you?"}
                    </h4>
                    <div className="grid grid-cols-1 gap-2.5">
                      {[
                        { val: "warm 5 star all inclusive beach", label: "🏖️ Warm 5★ All-Inclusive Sea" },
                        { val: "Italy multi-city rail tour", label: "🚂 Multi-City European Rail" },
                        { val: "Paris Disneyland park magic", label: "✨ Disneyland & Fairytale" },
                        { val: "cheap quick Europe weekend", label: "⚡ Express City-Break Flash Deal" },
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => {
                            setQuizVibe(opt.val);
                            setQuizStep(2);
                          }}
                          className="p-4 rounded-2xl bg-white border border-[#1A1816]/10 hover:border-[#DF5A38] shadow-modern-card text-left text-sm font-semibold cursor-pointer transition-all"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {quizStep === 2 && (
                  <div className="space-y-4">
                    <div className="font-mono text-[11px] font-bold text-[#DF5A38]">
                      STEP 3 OF 3 · AIRPORT & BUDGET
                    </div>
                    <h4 className="font-serif text-2xl font-semibold text-[#1A1816]">
                      {prefs.lang === "ka"
                        ? "საიდან გაფრენა და ბიუჯეტი?"
                        : "Departure airport & comfort budget?"}
                    </h4>
                    <div className="grid grid-cols-1 gap-2.5">
                      {[
                        { val: "Kutaisi under 1300 GEL", label: "✈️ Kutaisi (KUT) · Under 1,300₾" },
                        { val: "Kutaisi under 1800 GEL", label: "✈️ Kutaisi (KUT) · Up to 1,800₾" },
                        { val: "Tbilisi under 3200 GEL", label: "✈️ Tbilisi (TBS) · Up to 3,200₾" },
                        { val: "Tbilisi luxury", label: "💎 Tbilisi (TBS) · 5★ Luxury Unlimited" },
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => void finishQuiz(opt.val)}
                          className="p-4 rounded-2xl bg-white border border-[#1A1816]/10 hover:border-[#DF5A38] shadow-modern-card text-left text-sm font-semibold cursor-pointer transition-all"
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {quizStep === 3 && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-emerald-700">
                        <Check className="w-3.5 h-3.5" />
                        TOP 3 PERSONALIZED MATCHES
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuizStep(0)}
                        className="text-xs font-semibold text-[#DF5A38] cursor-pointer"
                      >
                        Retake Quiz
                      </button>
                    </div>
                    <div className="space-y-2.5">
                      {quizMatches.map((m) => (
                        <a
                          key={m.tour.id}
                          href={`/tours/${m.tour.slug}`}
                          className="flex items-center gap-3 rounded-2xl bg-white p-3 border border-[#1A1816]/8 shadow-modern-card hover:border-[#DF5A38]"
                        >
                          <img
                            src={m.tour.images[0]}
                            alt={m.tour.titleEn}
                            className="w-16 h-16 rounded-xl object-cover shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-mono text-[10px] font-bold text-[#DF5A38]">
                              {m.matchScore}% FIT · {m.tour.departureAirports.join("/")}
                            </div>
                            <div className="font-serif text-lg font-semibold text-[#1A1816] truncate">
                              {prefs.lang === "ka" ? m.tour.titleKa : m.tour.titleEn}
                            </div>
                            <div className="font-mono text-xs font-bold text-[#1A1816]">
                              {formatMoney(m.tour.pricePerPersonGel, prefs.currency, rates)} / person
                            </div>
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <a
                  href={`https://wa.me/${cleanWa}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center justify-center gap-2 rounded-full bg-[#1A1816] text-white py-3 text-xs font-semibold"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-400" />
                  <span>
                    {prefs.lang === "ka"
                      ? "პირდაპირ მარიამთან კონსულტაცია"
                      : "Talk Directly to Mariami on WhatsApp"}
                  </span>
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
