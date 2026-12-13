"use client";
import { useEffect, useRef, useState } from "react";
import {
  Box,
  Activity,
  CirclePlay,
  Trash2,
  Send,
  Sparkles,
} from "lucide-react";
import { Entry, staticPreview } from "@/lib/clinic";
import { guide, type Language } from "@/lib/assistant";
import data from "@/data/clinical.json";
import {
  ui,
  guidedReply,
  concernTitle,
  concernReply,
  toothReply,
  treatmentReply,
  type Reply,
} from "@/lib/mahiGuide";
import ToothChart from "./ToothChart";
import { type Numbering, toothCode, fdis } from "@/lib/teeth";
import { categories, procedureById } from "@/lib/treatments";
type Message = Reply & { question: string };
export default function Assistant({
  go,
  entries,
  initialTooth,
}: {
  go: (s: string) => void;
  entries: Entry[];
  initialTooth: number;
}) {
  const [language, lang] = useState<Language>("English"),
    [chat, log] = useState<Message[]>([]),
    [draft, type] = useState(""),
    [busy, wait] = useState(false),
    [online, allow] = useState(false),
    [provider, ready] = useState(false),
    [service, say] = useState("");
  const end = useRef<HTMLDivElement>(null),
    seq = useRef(0);
  const g = guide[language],
    w = ui[language];
  const [system, setSystem] = useState<Numbering>("FDI"),
    [tooth, select] = useState(0),
    [picker, show] = useState(""),
    [intro, setIntro] = useState(fdis.includes(initialTooth));
  const pending = useRef<AbortController | null>(null);
  const tools = [
    ["tooth", Box],
    ["problem", Activity],
    ["treatment", CirclePlay],
  ] as const;
  function reset() {
    pending.current?.abort();
    seq.current++;
    wait(false);
    show("");
    log([]);
    say("");
    type("");
    select(0);
    setIntro(false);
  }
  function append(question: string, reply: Reply) {
    log((list) => [...list, { question, ...reply }]);
    show("");
  }
  function answer(a: Reply) {
    return (
      <div className={"bubble answer-card" + (a.urgent ? " urgent" : "")}>
        <span>{a.text}</span>
        {a.actions?.map((link) => (
          <button
            key={link.route}
            className="chip"
            onClick={() => go(link.route)}
          >
            {link.label}
          </button>
        ))}
      </div>
    );
  }

  useEffect(() => {
    if (!staticPreview) {
      fetch("/api/mahi")
        .then(async (response) => {
          if (!response.ok) throw Error("Assistant status is unavailable.");
          return (await response.json()) as { enabled?: boolean };
        })
        .then((result) => ready(result.enabled === true))
        .catch((error) => {
          console.error("Could not check MAHI AI availability", error);
          say("The optional server assistant is unavailable; the local guide remains available.");
        });
    }
    return () => {
      seq.current++;
      pending.current?.abort();
    };
  }, []);
  useEffect(() => {
    if (chat.length) end.current?.scrollIntoView({ block: "nearest" });
  }, [chat]);
  async function send(raw: string) {
    const q = raw.trim();
    if (!q || busy) return;
    type("");
    const contact = entries
      .filter((e) => e.section === "contact")
      .map((e) => e.title + " · " + e.body)
      .join("\n");
    say("");
    const local = guidedReply(q, language, contact);
    if (local) {
      append(q, local);
      return;
    }
    if (!online || !provider) {
      append(q, { text: g.fallback });
      return;
    }
    const req = ++seq.current;
    wait(true);
    show("");
    const controller = new AbortController();
    pending.current = controller;
    try {
      const res = await fetch("/api/mahi", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, language }),
      });
      const result = (await res.json()) as { answer?: unknown };
      if (!res.ok || typeof result.answer !== "string") throw Error();
      if (req === seq.current) append(q, { text: result.answer });
    } catch {
      if (req === seq.current) {
        say(w.cloud);
        append(q, { text: g.fallback });
      }
    } finally {
      if (req === seq.current) wait(false);
    }
  }
  return (
    <div className="modal-body chat">
      <div className="chat-head">
        <span className="assistant-orb">
          <Sparkles size={19} />
        </span>
        <div>{online && provider ? "OpenAI" : w.local}</div>
        <select
          aria-label="Assistant language"
          value={language}
          onChange={(e) => {
            reset();
            if (intro) setIntro(true);
            lang(e.target.value as Language);
          }}
        >
          {Object.keys(guide).map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button
          className="icon-btn"
          aria-label={w.clear}
          title={w.clear}
          onClick={reset}
        >
          <Trash2 size={16} />
        </button>
      </div>
      <div className="chat-thread" aria-live="polite">
        {!intro && !chat.length && <p className="bubble">{g.hello}</p>}
        {intro && answer(toothReply(initialTooth, language))}
        {chat.map((m, i) => (
          <div key={i}>
            <p className="bubble question">{m.question}</p>
            {answer(m)}
          </div>
        ))}
        {busy && <p>…</p>}
        <div ref={end} />
      </div>
      <div className="quick-tools">
        {tools.map(([key, Icon]) => (
          <button
            key={key}
            disabled={busy}
            aria-expanded={picker === key}
            onClick={() => show(picker === key ? "" : key)}
          >
            <Icon size={17} />
            {w[key]}
          </button>
        ))}
      </div>
      {picker === "tooth" && (
        <ToothChart
          system={system}
          onSystem={setSystem}
          tooth={tooth}
          onSelect={(n) => {
            select(n);
            append(
              system + " " + toothCode(n, system),
              toothReply(n, language, system),
            );
          }}
        />
      )}
      {picker === "problem" && (
        <div className="control-strip">
          {data.concerns.map((c) => (
            <button
              className="chip"
              key={c.id}
              onClick={() =>
                append(concernTitle(c, language), concernReply(c, language))
              }
            >
              {concernTitle(c, language)}
            </button>
          ))}
        </div>
      )}
      {picker === "treatment" && (
        <label>
          {w.treatment}
          <select
            value=""
            onChange={(e) => {
              const p = procedureById(e.target.value);
              append(p.title, treatmentReply(p, language));
            }}
          >
            <option disabled value="">
              {w.treatment}
            </option>
            {categories.map((g) => (
              <optgroup label={g.name} key={g.name}>
                {g.guides.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      )}
      {!picker && (
        <div className="control-strip">
          {[w.numbers, ...g.topics].map((s) => (
            <button
              key={s}
              className="chip"
              disabled={busy}
              onClick={() => send(s)}
            >
              {s}
            </button>
          ))}
        </div>
      )}
      {provider && (
        <label className="check">
          <input
            type="checkbox"
            checked={online}
            disabled={busy}
            onChange={(e) => allow(e.target.checked)}
          />
          {w.opt}
        </label>
      )}
      <form
        className="chat-form"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <input
          aria-label={g.placeholder}
          placeholder={g.placeholder}
          value={draft}
          maxLength={700}
          onChange={(e) => type(e.target.value)}
        />
        <button
          className="btn primary"
          disabled={busy || !draft.trim()}
          aria-label={g.send}
        >
          <Send size={18} />
        </button>
      </form>
      <small>
        {g.privacy} {g.limit}
      </small>
      {service && <p role="status">{service}</p>}
    </div>
  );
}
