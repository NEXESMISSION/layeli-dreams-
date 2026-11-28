"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen, RotateCcw, Sparkles } from "lucide-react";
import { useShop } from "./ShopProvider";
import { personalize, type StoryContent } from "@/content/stories/types";
import { LogoMark } from "@/components/icons";
import { cn } from "@/lib/format";

export type ReaderStory = {
  slug: string;
  titles: { fr: string; ar: string };
  coverUrl: string;
  audience: "kids" | "couples";
};

/** Chaque page montre un détail différent de l'illustration (zoom + cadrage) */
const FRAMES = [
  { origin: "50% 22%", zoom: 1.55 },
  { origin: "28% 62%", zoom: 1.75 },
  { origin: "72% 42%", zoom: 1.65 },
  { origin: "50% 82%", zoom: 1.5 },
  { origin: "22% 24%", zoom: 1.8 },
  { origin: "78% 74%", zoom: 1.7 },
  { origin: "42% 46%", zoom: 1.45 },
  { origin: "62% 16%", zoom: 1.65 },
];

/** Où passe la frontière « à colorier / colorié » sur chaque page : [haut %, bas %] */
const SPLITS: [number, number][] = [
  [62, 38],
  [44, 70],
  [70, 46],
  [36, 60],
  [56, 34],
  [66, 52],
  [40, 64],
  [58, 40],
];
const CRAYONS = ["#f26f4f", "#f5c451", "#6556c4", "#2e9e5b", "#e888a0", "#3a5bd9"];

/**
 * Page de coloriage : une partie encore « à colorier » (dessin sans couleur),
 * l'autre déjà coloriée, avec un crayon sur la frontière.
 */
export function ColoringIllustration({
  src,
  index,
  label,
  className = "",
  zoomed = true,
}: {
  src: string;
  index: number;
  label?: string;
  className?: string;
  zoomed?: boolean;
}) {
  const frame = FRAMES[index % FRAMES.length];
  const [top, bottom] = SPLITS[index % SPLITS.length];
  const crayon = CRAYONS[index % CRAYONS.length];
  const imgStyle = zoomed ? { transformOrigin: frame.origin, transform: `scale(${frame.zoom})` } : undefined;
  return (
    <div className={cn("relative overflow-hidden bg-white", className)} dir="ltr">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="absolute inset-0 size-full object-cover" style={imgStyle} />
      {/* partie « à colorier » */}
      <div className="absolute inset-0" style={{ clipPath: `polygon(0 0, ${top}% 0, ${bottom}% 100%, 0 100%)` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          className="absolute inset-0 size-full object-cover"
          style={{ ...imgStyle, filter: "grayscale(1) contrast(1.35) brightness(1.45)" }}
        />
        <div className="absolute inset-0 bg-white/25" />
      </div>
      {/* trait de crayon sur la frontière */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full" aria-hidden>
        <line x1={top} y1="0" x2={bottom} y2="100" stroke={crayon} strokeWidth="3" strokeLinecap="round" strokeDasharray="1 6" vectorEffect="non-scaling-stroke" />
      </svg>
      {/* le crayon */}
      <svg viewBox="0 0 24 120" className="pointer-events-none absolute h-[38%] drop-shadow-md" style={{ left: `calc(${bottom}% - 4%)`, bottom: "-4%", transform: `rotate(${top > bottom ? 22 : -22}deg)` }} aria-hidden>
        <rect x="4" y="0" width="16" height="84" rx="3" fill={crayon} />
        <rect x="4" y="12" width="16" height="6" fill="#fff" opacity=".55" />
        <rect x="4" y="66" width="16" height="6" fill="#fff" opacity=".55" />
        <path d="M4 84h16l-8 26z" fill="#f3d9a4" />
        <path d="M9.5 101.5h5L12 110z" fill={crayon} />
      </svg>
      {label && (
        <span className="absolute start-3 top-3 rounded-full bg-white/95 px-3 py-1.5 text-[12px] font-extrabold text-night-800 shadow" dir="auto">
          🖍️ {label}
        </span>
      )}
    </div>
  );
}

const STAR = "M0-12L3-3 12 0 3 3 0 12-3 3-12 0-3-3Z";
const HEART = "M0-6C-3-11-11-9-9-2-7 3 0 7 0 9 0 7 7 3 9-2 11-9 3-11 0-6Z";

/** Petits motifs décoratifs (étoiles, cœurs, bulles…) */
export function Motif({ type, color = "#fff", className = "" }: { type: StoryContent["motif"]; color?: string; className?: string }) {
  const spots: [number, number, number][] = [
    [12, 14, 1],
    [86, 10, 0.8],
    [90, 46, 0.6],
    [8, 70, 0.7],
    [80, 88, 0.9],
  ];
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={cn("pointer-events-none absolute inset-0 size-full", className)} aria-hidden>
      {spots.map(([x, y, s], i) => {
        const tr = `translate(${x} ${y}) scale(${s * 0.45})`;
        if (type === "hearts") return <path key={i} d={HEART} transform={tr} fill={color} />;
        if (type === "bubbles") return <circle key={i} cx={x} cy={y} r={s * 3} fill="none" stroke={color} strokeWidth="0.8" />;
        if (type === "leaves") return <ellipse key={i} cx={x} cy={y} rx={s * 2} ry={s * 4.5} transform={`rotate(${i * 40 - 60} ${x} ${y})`} fill={color} />;
        if (type === "clouds")
          return (
            <g key={i} transform={`translate(${x} ${y}) scale(${s})`} fill={color}>
              <circle r="3" />
              <circle cx="3.5" cy="-1" r="3.6" />
              <circle cx="7" r="2.6" />
            </g>
          );
        return <path key={i} d={STAR} transform={tr} fill={color} />;
      })}
    </svg>
  );
}

export function BookReader({ story, content }: { story: ReaderStory; content: StoryContent }) {
  const { t, lang } = useShop();
  const router = useRouter();
  const couples = story.audience === "couples";
  const title = lang === "ar" ? story.titles.ar || story.titles.fr : story.titles.fr;
  const total = content.pages.length;

  const [page, setPage] = useState(0); // 0 = couverture, 1..total = pages, total+1 = fin
  const [gender, setGender] = useState<"boy" | "girl">("boy");
  const [name, setName] = useState(couples ? t("reader.default_p1") : t("reader.default_boy"));
  const [partner, setPartner] = useState(t("reader.default_p2"));
  const touchX = useRef<number | null>(null);

  const p = { name: name.trim() || "…", partner: partner.trim() || "…", gender };
  const rtl = lang === "ar";
  const last = total + 1;

  const go = (d: number) => setPage((x) => Math.max(0, Math.min(last, x + d)));

  useEffect(() => {
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowRight") go(rtl ? -1 : 1);
      if (e.key === "ArrowLeft") go(rtl ? 1 : -1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rtl]);

  function setGenderSmart(g: "boy" | "girl") {
    // si le prénom est encore celui de l'exemple, on change aussi le prénom
    if (g === "girl" && name === t("reader.default_boy")) setName(t("reader.default_girl"));
    if (g === "boy" && name === t("reader.default_girl")) setName(t("reader.default_boy"));
    setGender(g);
  }

  function create() {
    try {
      sessionStorage.setItem(
        "ld_prefill",
        JSON.stringify({ slug: story.slug, heroName: name.trim(), partnerName: couples ? partner.trim() : undefined, gender: couples ? undefined : gender }),
      );
    } catch {
      /* rien */
    }
    router.push(`/histoires/${story.slug}?creer=1`);
  }

  const heroHere = couples ? t("reader.heroes_here", { name: p.name, partner: p.partner }) : personalize(t("reader.hero_here"), p);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#1b1842] text-white" role="dialog" aria-modal="true" aria-label={title}>
      {/* Barre du haut */}
      <div className="mx-auto flex w-full max-w-5xl items-center gap-2 px-3 pt-2.5">
        <Link href={`/histoires/${story.slug}`} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20" aria-label={t("reader.back")}>
          <ArrowLeft className="size-5 rtl:rotate-180" />
        </Link>
        <div className="min-w-0 flex-1 text-center">
          <p className="truncate text-[15px] font-extrabold">{title}</p>
          <p className="text-xs font-bold text-white/60">
            {page >= 1 && page <= total ? t("reader.page", { n: page, total }) : " "}
          </p>
        </div>
        <span className="flex size-11 shrink-0 items-center justify-center">
          <LogoMark className="h-8 w-auto" />
        </span>
      </div>

      {/* Personnalisation en direct */}
      <div className="mx-auto mt-2 flex w-full max-w-5xl flex-wrap items-center justify-center gap-2 px-3">
        <span className="hidden text-sm font-bold text-white/70 sm:inline">{t("reader.try")}</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value.slice(0, 20))}
          aria-label={couples ? t("reader.name1") : t("reader.name_kid")}
          className="h-10 w-32 rounded-full bg-white px-4 text-center text-[15px] font-extrabold text-ink outline-none focus:ring-2 focus:ring-gold"
        />
        {couples ? (
          <>
            <span className="font-extrabold text-gold">&</span>
            <input
              value={partner}
              onChange={(e) => setPartner(e.target.value.slice(0, 20))}
              aria-label={t("reader.name2")}
              className="h-10 w-32 rounded-full bg-white px-4 text-center text-[15px] font-extrabold text-ink outline-none focus:ring-2 focus:ring-gold"
            />
          </>
        ) : (
          <div className="flex rounded-full bg-white/10 p-1" role="radiogroup">
            {(["boy", "girl"] as const).map((g) => (
              <button
                key={g}
                type="button"
                role="radio"
                aria-checked={gender === g}
                onClick={() => setGenderSmart(g)}
                className={cn("h-8 rounded-full px-3 text-sm font-extrabold transition", gender === g ? "bg-gold text-night-900" : "text-white/80")}
              >
                {g === "boy" ? "👦" : "👧"} {t(g === "boy" ? "reader.boy" : "reader.girl")}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Le livre */}
      <div
        className="flex min-h-0 flex-1 items-center justify-center px-3 py-3"
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) < 50) return;
          go((dx < 0) !== rtl ? 1 : -1);
        }}
      >
        <div key={page} className="relative flex h-full max-h-[760px] w-full max-w-5xl animate-step flex-col overflow-hidden rounded-[22px] bg-[#fffaf2] text-ink shadow-2xl md:grid md:max-h-[680px] md:w-auto md:aspect-[16/10] md:grid-cols-2">
          {page === 0 && (
            <>
              <div className="relative h-[46%] shrink-0 overflow-hidden md:h-auto">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={story.coverUrl} alt="" className="size-full object-cover" />
              </div>
              <div className="relative flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
                <Motif type={content.motif} color={content.colors[1]} className="opacity-25" />
                <LogoMark className="relative h-12 w-auto" />
                <h1 className="relative text-3xl leading-tight font-semibold md:text-4xl">{title}</h1>
                <p className="relative font-display text-lg text-coral-600 italic rtl:not-italic">
                  {couples ? t("reader.for_couple", { name: p.name, partner: p.partner }) : t("reader.for", { name: p.name })}
                </p>
                <button type="button" onClick={() => go(1)} className="btn-primary relative mt-2">
                  <BookOpen className="size-5" /> {t("reader.start")}
                </button>
                <p className="relative max-w-xs text-xs text-muted">{t("reader.swipe")}</p>
              </div>
            </>
          )}

          {page >= 1 && page <= total && (
            <>
              {/* Illustration */}
              <div className="relative h-[44%] shrink-0 md:h-auto">
                <ColoringIllustration src={story.coverUrl} index={page - 1} label={t("reader.to_color")} className="size-full" />
                <span className="absolute start-3 bottom-3 max-w-[70%] rounded-full bg-white/95 px-3 py-1.5 text-[12px] leading-tight font-bold text-night-800 shadow">
                  ✨ {heroHere}
                </span>
              </div>
              {/* Texte */}
              <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto px-6 pt-6 pb-4 md:justify-center md:px-12">
                <Motif type={content.motif} color={content.colors[1]} className="opacity-20" />
                <p
                  className={cn(
                    "relative font-display text-[1.3rem] leading-[1.6] text-ink md:text-[1.55rem]",
                    page === 1 && "ltr:first-letter:float-left ltr:first-letter:me-2 ltr:first-letter:text-6xl ltr:first-letter:leading-[0.9] ltr:first-letter:font-semibold ltr:first-letter:text-coral-500",
                  )}
                >
                  {personalize(lang === "ar" ? content.pages[page - 1].ar : content.pages[page - 1].fr, p)}
                </p>
                <p className="relative mt-auto pt-4 text-center text-sm font-bold text-muted">— {page} —</p>
              </div>
              <div className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-10 -translate-x-1/2 bg-gradient-to-r from-transparent via-black/10 to-transparent md:block" />
            </>
          )}

          {page === last && (
            <div className="relative col-span-2 flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
              <Motif type={content.motif} color={content.colors[1]} className="opacity-30" />
              <Sparkles className="relative size-10 text-gold" />
              <h2 className="relative text-5xl font-semibold">{t("reader.end")}</h2>
              <p className="relative max-w-md text-[17px] text-muted">
                {couples ? t("reader.end_text_couple") : t("reader.end_text", { name: p.name })}
              </p>
              <button type="button" onClick={create} className="btn-primary relative w-full max-w-sm text-[16px]">
                <Sparkles className="size-5" /> {couples ? t("reader.create_couple") : t("reader.create", { name: p.name })}
              </button>
              <div className="relative flex flex-wrap justify-center gap-2">
                <button type="button" onClick={() => setPage(0)} className="btn-ghost btn-sm">
                  <RotateCcw className="size-4" /> {t("reader.again")}
                </button>
                <Link href={`/histoires/${story.slug}`} className="btn-ghost btn-sm">
                  {t("reader.back")}
                </Link>
              </div>
              <p className="relative text-xs text-muted">{t("reader.example")}</p>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <div className="pb-safe mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 pt-1 pb-4">
        <button
          type="button"
          onClick={() => go(-1)}
          disabled={page === 0}
          className="flex size-14 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20 disabled:opacity-30"
          aria-label={t("reader.prev")}
        >
          <ArrowLeft className="size-6 rtl:rotate-180" />
        </button>
        <div className="flex flex-wrap items-center justify-center gap-1.5" aria-hidden>
          {Array.from({ length: last + 1 }, (_, i) => (
            <button
              key={i}
              type="button"
              tabIndex={-1}
              onClick={() => setPage(i)}
              className={cn("h-2 rounded-full transition-all", i === page ? "w-6 bg-gold" : "w-2 bg-white/30")}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => go(1)}
          disabled={page === last}
          className="flex size-14 items-center justify-center rounded-full bg-coral-500 shadow-lift transition hover:bg-coral-600 disabled:opacity-30"
          aria-label={t("reader.next")}
        >
          <ArrowRight className="size-6 rtl:rotate-180" />
        </button>
      </div>
    </div>
  );
}
