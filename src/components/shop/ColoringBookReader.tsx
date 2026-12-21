"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronLeft, ChevronRight, Pencil, Sparkles } from "lucide-react";
import { useShop } from "./ShopProvider";
import { personalize } from "@/content/stories";
import { DEFAULT_CERT_LAYOUT, bookImage, pageFile, type Bi, type ColoringBook } from "@/content/books/types";
import { cn } from "@/lib/format";

type Sheet =
  | { key: string; kind: "cover" }
  | { key: string; kind: "story"; img: string; text: Bi }
  | { key: string; kind: "portrait"; img: string }
  | { key: string; kind: "cert"; img: string }
  | { key: string; kind: "end" };

/** Le prénom ressort dans les phrases */
function withName(text: string, name: string) {
  if (!name || !text.includes(name)) return text;
  return text.split(name).flatMap((part, k) => (k ? [<strong key={k} className="text-coral-600">{name}</strong>, part] : [part]));
}

/**
 * Feuilleter le vrai livre : chaque page telle qu'elle sera imprimée
 * (grand dessin à colorier + une phrase courte), avec le prénom de l'enfant.
 */
export function ColoringBookReader({
  book,
  story,
}: {
  book: ColoringBook;
  story: { slug: string; title: string; coverUrl: string; price: number };
}) {
  const { t, lang, price } = useShop();
  const router = useRouter();
  const rtl = lang === "ar";
  const model = book.model ?? "boy";
  const [name, setName] = useState(t(model === "girl" ? "reader.default_girl" : "reader.default_boy"));
  const [gender, setGender] = useState<"boy" | "girl">(model);
  const [i, setI] = useState(0);
  const thumbs = useRef<(HTMLButtonElement | null)[]>([]);
  const touchX = useRef<number | null>(null);
  const shown = name.trim() || "…";
  const p = { name: shown, gender };
  const L = (b: Bi) => personalize(rtl ? b.ar : b.fr, p);

  const sheets = useMemo<Sheet[]>(
    () => [
      { key: "cover", kind: "cover" },
      ...book.pages.map((pg, k) => ({ key: pageFile(k), kind: "story" as const, img: bookImage(book.slug, pageFile(k)), text: pg })),
      { key: "portrait", kind: "portrait", img: bookImage(book.slug, "portrait") },
      { key: "cert", kind: "cert", img: bookImage(book.slug, "certificat") },
      { key: "end", kind: "end" },
    ],
    [book],
  );
  const total = sheets.length;
  const go = useCallback((d: number) => setI((x) => Math.min(total - 1, Math.max(0, x + d))), [total]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowRight") go(rtl ? -1 : 1);
      if (e.key === "ArrowLeft") go(rtl ? 1 : -1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, rtl]);

  useEffect(() => {
    thumbs.current[i]?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [i]);

  function setGenderSmart(g: "boy" | "girl") {
    if (g === "girl" && name === t("reader.default_boy")) setName(t("reader.default_girl"));
    if (g === "boy" && name === t("reader.default_girl")) setName(t("reader.default_boy"));
    setGender(g);
  }

  function create() {
    try {
      sessionStorage.setItem("ld_prefill", JSON.stringify({ slug: story.slug, heroName: name.trim(), gender }));
    } catch {
      /* rien */
    }
    router.push(`/histoires/${story.slug}?creer=1`);
  }

  const cert = book.certLayout ?? DEFAULT_CERT_LAYOUT;
  const s = sheets[i];
  const next = sheets[i + 1];

  return (
    <div className="container-x pt-4 pb-32 md:pt-6 md:pb-16">
      {/* En-tête : retour, titre, prénom */}
      <div className="flex flex-wrap items-center gap-3">
        <Link href={`/histoires/${story.slug}`} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white shadow-soft ring-1 ring-ink/5" aria-label={t("reader.back")}>
          <ArrowLeft className="size-5 rtl:rotate-180" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-semibold sm:text-2xl">{story.title}</h1>
          <p className="flex items-center gap-1.5 text-[13px] font-bold text-muted">
            <Sparkles className="size-3.5 shrink-0 text-gold" /> <span className="truncate">{personalize(t("book.face_note"), p)}</span>
          </p>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <label htmlFor="reader-name" className="sr-only">{t("reader.name_kid")}</label>
          <input
            id="reader-name"
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 20))}
            placeholder={t("reader.name_kid")}
            className="h-11 min-w-0 flex-1 rounded-full bg-white px-4 text-center font-extrabold shadow-soft ring-1 ring-ink/10 outline-none focus:ring-2 focus:ring-night-500 sm:w-40 sm:flex-none"
          />
          <div className="flex rounded-full bg-white p-1 shadow-soft ring-1 ring-ink/10" role="radiogroup" aria-label={t("reader.name_kid")}>
            {(["boy", "girl"] as const).map((g) => (
              <button
                key={g}
                type="button"
                role="radio"
                aria-checked={gender === g}
                onClick={() => setGenderSmart(g)}
                className={cn("h-9 rounded-full px-3.5 text-sm font-extrabold transition", gender === g ? "bg-night-800 text-white" : "text-muted")}
              >
                {t(g === "boy" ? "reader.boy" : "reader.girl")}
              </button>
            ))}
          </div>
          <button type="button" onClick={create} className="btn-primary hidden h-11 px-5 lg:inline-flex">
            {t("book.end")} · {price(story.price)}
          </button>
        </div>
      </div>

      {/* La page, au format du livre (carré 20 × 20 cm), toujours entière à l'écran */}
      <div className="relative mx-auto mt-5" style={{ maxWidth: "min(40rem, calc(100dvh - 17rem))" }}>
        <div
          className="@container relative aspect-square w-full overflow-hidden rounded-2xl bg-white shadow-lift ring-1 ring-ink/5 select-none"
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            touchX.current = null;
            if (Math.abs(dx) > 45) go((dx < 0) !== rtl ? 1 : -1);
          }}
        >
          {s.kind === "cover" && (
            <div className="relative h-full bg-cream">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={story.coverUrl}
                alt=""
                className="absolute inset-y-0 end-0 h-full w-[58%] object-cover"
                style={{ clipPath: rtl ? "ellipse(100% 92% at 0% 50%)" : "ellipse(100% 92% at 100% 50%)" }}
                draggable={false}
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/logo.png" alt="" className="absolute start-[7%] top-[7%] w-[16%]" draggable={false} />
              <div className="absolute inset-y-0 start-0 flex w-[42%] flex-col justify-center ps-[7%] pt-[14%]">
                <p className="text-[clamp(8px,1.5cqw,13px)] font-black tracking-[.18em] text-coral-600 uppercase rtl:tracking-normal">{t("book.cover_kicker")}</p>
                <p className="mt-[5%] font-display text-[clamp(15px,4.4cqw,36px)] leading-[1.1] font-semibold text-night-800">{L(book.title)}</p>
                <p className="mt-[5%] text-[clamp(12px,2.6cqw,22px)] font-bold text-muted">
                  {t("book.cover_for")} <span className="font-display text-[clamp(18px,5.4cqw,44px)] leading-none font-semibold text-coral-600">{shown}</span>
                </p>
              </div>
            </div>
          )}

          {s.kind === "story" && (
            <div className="flex h-full flex-col">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.img} alt="" className="mx-[4.5%] mt-[6%] aspect-[3/2] w-[91%] object-contain" draggable={false} />
              <div className="flex flex-1 items-center justify-center px-[8%] pb-[7%]">
                <p className="text-center text-[clamp(13px,2.9cqw,24px)] leading-snug font-extrabold text-balance">{withName(L(s.text), shown)}</p>
              </div>
            </div>
          )}

          {s.kind === "portrait" && (
            <div className="flex h-full flex-col items-center">
              <p className="px-[6%] pt-[8%] text-center font-display text-[clamp(14px,3.4cqw,28px)] font-semibold text-balance">{L(book.portrait)}</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.img} alt="" className="mx-[4.5%] mt-[4%] aspect-[3/2] w-[91%] object-contain" draggable={false} />
            </div>
          )}

          {s.kind === "cert" && (
            <div className="absolute inset-x-[4%] top-1/2 aspect-[3/2] -translate-y-1/2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.img} alt="" className="size-full object-fill" draggable={false} />
              <p
                className="absolute text-center text-[clamp(7px,1.45cqw,16px)] font-extrabold tracking-wider uppercase rtl:tracking-normal"
                style={{ top: `${cert.banner - 0.3}%`, left: `${cert.bannerInset ?? 30}%`, right: `${cert.bannerInset ?? 30}%` }}
              >
                {L(book.certificate.banner)}
              </p>
              <div
                className="absolute flex flex-col items-center gap-[1.2cqw] text-center"
                style={{ top: `${cert.text - 2}%`, left: `${cert.left - 1}%`, right: `${cert.right - 1}%` }}
              >
                <p className="font-display text-[clamp(14px,3cqw,32px)] font-semibold">{withName(L(book.certificate.bravo), shown)}</p>
                <p className="text-[clamp(9px,1.5cqw,16px)] leading-snug font-bold text-balance">{L(book.certificate.text)}</p>
                <p className="text-[clamp(8px,1.15cqw,12px)] font-bold text-muted">{L(book.certificate.signed)}</p>
              </div>
            </div>
          )}

          {s.kind === "end" && (
            <div className="flex h-full flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_0%,#e9e3f5,transparent_70%)] p-[5%] text-center">
              <Pencil className="size-[clamp(22px,4cqw,44px)] text-coral-500" />
              <p className="mt-[2%] font-display text-[clamp(18px,3.6cqw,40px)] leading-tight font-semibold">{withName(personalize(t("book.end_title"), p), shown)}</p>
              <p className="mt-[2%] max-w-[70%] text-[clamp(11px,1.7cqw,18px)] font-bold text-muted text-balance">{personalize(t("book.end_text"), p)}</p>
              <button type="button" onClick={create} className="btn-primary mt-[4%] h-auto px-[4%] py-[1.6%] text-[clamp(13px,1.9cqw,20px)]">
                {personalize(t("book.cta"), p)} · {price(story.price)}
              </button>
            </div>
          )}

          {/* le dessin suivant se charge à l'avance */}
          {next && "img" in next && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={next.img} alt="" className="hidden" />
          )}
        </div>

        {/* Flèches sur les côtés (ordinateur) */}
        <button type="button" onClick={() => go(-1)} disabled={i === 0} aria-label={t("reader.prev")}
          className="absolute top-1/2 -start-5 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-lift ring-1 ring-ink/10 transition disabled:opacity-0 lg:flex">
          <ChevronLeft className="size-6 rtl:rotate-180" />
        </button>
        <button type="button" onClick={() => go(1)} disabled={i === total - 1} aria-label={t("reader.next")}
          className="absolute top-1/2 -end-5 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-night-800 text-white shadow-lift transition disabled:opacity-0 lg:flex">
          <ChevronRight className="size-6 rtl:rotate-180" />
        </button>
      </div>

      {/* Navigation sous la page */}
      <div className="mx-auto mt-4 flex max-w-5xl items-center justify-between gap-3">
        <button type="button" onClick={() => go(-1)} disabled={i === 0} className="btn-ghost h-11 px-4 disabled:opacity-40 lg:invisible" aria-label={t("reader.prev")}>
          <ChevronLeft className="size-5 rtl:rotate-180" />
        </button>
        <p className="text-sm font-extrabold text-muted tabular-nums">{t("reader.page", { n: i + 1, total })}</p>
        <button type="button" onClick={() => go(1)} disabled={i === total - 1} className="btn-dark h-11 px-4 disabled:opacity-40 lg:invisible" aria-label={t("reader.next")}>
          <ChevronRight className="size-5 rtl:rotate-180" />
        </button>
      </div>

      {/* Toutes les pages en miniature */}
      <div className="mx-auto mt-3 max-w-5xl">
        <p className="mb-2 text-xs font-extrabold tracking-wider text-muted uppercase rtl:tracking-normal">{t("book.pages")}</p>
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2">
          {sheets.map((sh, k) => (
            <button
              key={sh.key}
              ref={(el) => {
                thumbs.current[k] = el;
              }}
              type="button"
              onClick={() => setI(k)}
              aria-label={t("reader.page", { n: k + 1, total })}
              aria-current={k === i ? "page" : undefined}
              className={cn(
                "relative aspect-square w-16 shrink-0 overflow-hidden rounded-lg bg-white ring-1 ring-ink/10 transition sm:w-20",
                k === i ? "ring-2 ring-coral-500" : "opacity-75 hover:opacity-100",
              )}
            >
              {sh.kind === "cover" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={story.coverUrl} alt="" loading="lazy" className="size-full object-cover" />
              ) : "img" in sh ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={sh.img} alt="" loading="lazy" className="size-full object-contain p-0.5" />
              ) : (
                <span className="flex size-full items-center justify-center bg-coral-50 text-[11px] font-extrabold text-coral-700">{t("book.end")}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Commander, toujours à portée de pouce sur téléphone */}
      <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-ink/5 bg-cream/95 px-4 pt-3 backdrop-blur lg:hidden">
        <button type="button" onClick={create} className="btn-primary mb-3 w-full">
          {personalize(t("book.cta"), p)} · {price(story.price)}
        </button>
      </div>
    </div>
  );
}
