"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  ChevronDown,
  DatabaseBackup,
  Keyboard,
  Languages,
  LayoutDashboard,
  Package,
  ReceiptText,
  ScanBarcode,
  Search,
  Settings,
  Sparkles,
  Truck,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useMe } from "@/hooks/useAuth";
import { isAdmin } from "@/lib/perm";
import { GUIDE, type GuideLang, type PageKey } from "./content";

const LANG_KEY = "shop.guideLanguage";

// Order of the menu; names stay in English to match the screen.
const PAGES: { key: PageKey; href: string; name: string; icon: LucideIcon; ownerOnly?: boolean }[] = [
  { key: "home", href: "/dashboard", name: "Home", icon: LayoutDashboard },
  { key: "bill", href: "/pos", name: "Make a Bill", icon: ScanBarcode },
  { key: "items", href: "/inventory", name: "Items & Stock", icon: Package },
  { key: "suppliers", href: "/purchasing", name: "Suppliers & Buying", icon: Truck, ownerOnly: true },
  { key: "customers", href: "/customers", name: "Customers & Udhaar", icon: Users },
  { key: "bills", href: "/sales", name: "Old Bills", icon: ReceiptText },
  { key: "reports", href: "/reports", name: "Sales Reports", icon: BarChart3, ownerOnly: true },
  { key: "staff", href: "/team", name: "Staff Logins", icon: UserCog, ownerOnly: true },
  { key: "settings", href: "/settings", name: "Shop Settings", icon: Settings, ownerOnly: true },
];

export default function HelpPage() {
  const { data: me } = useMe();
  const owner = isAdmin(me);
  const [lang, setLang] = useState<GuideLang>("en");
  const [query, setQuery] = useState("");
  const g = GUIDE[lang];

  // English on first visit; afterwards the guide opens in the language last chosen on this PC.
  useEffect(() => {
    if (window.localStorage.getItem(LANG_KEY) === "ur") setLang("ur");
  }, []);
  const choose = (next: GuideLang) => {
    setLang(next);
    setQuery("");
    window.localStorage.setItem(LANG_KEY, next);
  };

  const words = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? g.words.filter((w) => `${w.word} ${w.meaning}`.toLowerCase().includes(q)) : g.words;
  }, [query, g]);
  const pages = PAGES.filter((p) => owner || !p.ownerOnly);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-10 pb-12" lang={lang === "ur" ? "ur-Latn" : "en"}>
      <section className="rise relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand to-[#0d4a2d] px-6 py-10 text-white shadow-lg sm:px-10">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" aria-hidden="true" />
        <div className="absolute -bottom-24 right-24 h-48 w-48 rounded-full bg-white/5" aria-hidden="true" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <p className="flex items-center gap-2 text-sm font-medium text-white/80">
            <BookOpen className="h-4 w-4" aria-hidden="true" /> {g.ui.badge}
          </p>
          <div role="radiogroup" aria-label={g.ui.language} className="flex items-center gap-1 rounded-xl bg-black/20 p-1">
            <Languages className="ml-1.5 h-4 w-4 text-white/70" aria-hidden="true" />
            {(
              [
                ["en", "English"],
                ["ur", "Roman Urdu"],
              ] as const
            ).map(([code, label]) => (
              <button
                key={code}
                type="button"
                role="radio"
                aria-checked={lang === code}
                onClick={() => choose(code)}
                className={`press rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${lang === code ? "bg-white text-brand" : "text-white/85 hover:bg-white/15"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <h1 className="relative mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{g.ui.title}</h1>
        <p className="relative mt-3 max-w-2xl text-white/85">{g.ui.intro}</p>
        <div className="relative mt-6 flex flex-wrap gap-2">
          <Link href="/pos" className="press rounded-xl bg-white px-4 py-2 text-sm font-semibold text-brand hover:bg-white/90">{g.ui.makeBill}</Link>
          <Link href="/inventory" className="press rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/25">{g.ui.seeItems}</Link>
          <a href="#words" className="press rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold hover:bg-white/25">{g.ui.wordList}</a>
        </div>
      </section>

      {owner && (
        <section aria-labelledby="first-day">
          <SectionTitle id="first-day" icon={Sparkles} title={g.ui.firstDay} text={g.ui.firstDayText} />
          <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.firstDay.map((s, i) => (
              <li key={s.href + i} className="rise" style={{ "--i": i } as React.CSSProperties}>
                <Link href={s.href} className="card-surface card-lift flex h-full gap-3 p-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-brand-foreground">{i + 1}</span>
                  <span>
                    <span className="block font-semibold text-foreground">{s.title}</span>
                    <span className="mt-1 block text-sm text-foreground-muted">{s.text}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section aria-labelledby="every-day">
        <SectionTitle id="every-day" icon={CalendarCheck} title={g.ui.everyDay} text={g.ui.everyDayText} />
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {g.daily.map((d, i) => (
            <div key={d.when} className="rise card-surface p-5" style={{ "--i": i } as React.CSSProperties}>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand">{d.when}</p>
              <ul className="mt-3 flex flex-col gap-2.5">
                {d.tasks.map((task) => (
                  <li key={task} className="flex gap-2 text-sm text-foreground">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                    {task}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="pages">
        <SectionTitle id="pages" icon={LayoutDashboard} title={g.ui.pages} text={g.ui.pagesText} />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {pages.map((p, i) => {
            const page = g.pages[p.key];
            return (
              <article key={p.href} className="rise card-surface flex flex-col p-5" style={{ "--i": i } as React.CSSProperties}>
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                    <p.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="flex flex-wrap items-center gap-2 text-lg font-semibold text-foreground">
                      {p.name}
                      {p.ownerOnly && <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-foreground-muted">{g.ui.ownerOnly}</span>}
                    </h3>
                    <p className="text-sm text-foreground-muted">{page.what}</p>
                  </div>
                </div>
                <ol className="mt-4 flex flex-1 flex-col gap-2">
                  {page.steps.map((step, n) => (
                    <li key={step} className="flex gap-2.5 text-sm text-foreground">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-border text-[11px] font-semibold text-foreground-muted">{n + 1}</span>
                      {step}
                    </li>
                  ))}
                </ol>
                <Link href={p.href} className="mt-4 self-start text-sm font-semibold text-brand hover:underline">
                  {g.ui.open(p.name)}
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="words-title" id="words">
        <SectionTitle id="words-title" icon={BookOpen} title={g.ui.wordList} text={g.ui.wordsText} />
        <label className="mb-4 flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2.5">
          <Search className="h-4 w-4 text-foreground/40" aria-hidden="true" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={g.ui.findWord} aria-label={g.ui.findWord} className="w-full bg-transparent text-sm outline-none placeholder:text-foreground/40" />
        </label>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {words.map((w) => (
            <div key={w.word} className="card-surface p-4">
              <dt className="font-semibold text-foreground">{w.word}</dt>
              <dd className="mt-1 text-sm text-foreground-muted">{w.meaning}</dd>
            </div>
          ))}
          {words.length === 0 && <p className="text-sm text-foreground/50">{g.ui.noWord(query)}</p>}
        </dl>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section aria-labelledby="questions" className="lg:col-span-2">
          <SectionTitle id="questions" icon={ChevronDown} title={g.ui.questions} />
          <div className="card-surface divide-y divide-border">
            {g.questions.map((x) => (
              <details key={x.q} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-medium text-foreground">
                  {x.q}
                  <ChevronDown className="h-4 w-4 shrink-0 text-foreground/40 transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="mt-2 text-sm text-foreground-muted">{x.a}</p>
              </details>
            ))}
          </div>
        </section>
        <section aria-labelledby="keys">
          <SectionTitle id="keys" icon={Keyboard} title={g.ui.keys} />
          <div className="card-surface flex flex-col gap-3 p-5">
            {g.keys.map((k) => (
              <div key={k.keys} className="flex items-center gap-3 text-sm">
                <kbd className="min-w-[4.5rem] rounded-lg border border-border bg-surface-muted px-2 py-1 text-center font-mono text-xs font-semibold text-foreground shadow-sm">{k.keys}</kbd>
                <span className="text-foreground">{k.does}</span>
              </div>
            ))}
          </div>
          <Link href="/settings?tab=Backup" className="card-surface card-lift mt-4 flex items-center gap-3 p-4">
            <DatabaseBackup className="h-6 w-6 text-brand" aria-hidden="true" />
            <span className="text-sm">
              <b className="block text-foreground">{g.ui.backupAsk}</b>
              <span className="text-foreground-muted">Shop Settings → Backup</span>
            </span>
          </Link>
        </section>
      </div>
    </div>
  );
}

function SectionTitle({ id, icon: Icon, title, text }: { id: string; icon: LucideIcon; title: string; text?: string }) {
  return (
    <div className="mb-4">
      <h2 id={id} className="flex items-center gap-2 text-xl font-semibold tracking-tight text-foreground">
        <Icon className="h-5 w-5 text-brand" aria-hidden="true" />
        {title}
      </h2>
      {text && <p className="mt-0.5 text-sm text-foreground-muted">{text}</p>}
    </div>
  );
}
