import Link from "next/link";
import { BookOpen } from "lucide-react";
import type { Story } from "@prisma/client";
import { formatPrice } from "@/lib/format";
import { getI18n, localizeStory } from "@/i18n/server";
import { getBook } from "@/content/books";

export async function StoryCard({ story, priority = false }: { story: Story; priority?: boolean }) {
  const { t, lang } = await getI18n();
  const { title, tagline } = localizeStory(story, lang);
  // « Feuilleter » seulement quand le vrai livre de coloriage existe
  const readable = Boolean(getBook(story.slug));
  return (
    <div className="group">
      <Link href={`/histoires/${story.slug}`} className="block">
        <div className="relative overflow-hidden rounded-[22px] bg-sand shadow-soft transition duration-300 group-hover:-translate-y-1 group-hover:shadow-lift">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={story.coverUrl}
            alt={t("card.cover_alt", { title })}
            className="aspect-[2/3] w-full object-cover"
            loading={priority ? "eager" : "lazy"}
          />
          <span
            className={`chip absolute start-2.5 top-2.5 backdrop-blur ${
              story.audience === "couples" ? "bg-rose-soft/90 text-coral-700" : "bg-white/90 text-night-700"
            }`}
          >
            {story.audience === "couples" ? t("card.couple") : story.ageRange ? ageLabel(story.ageRange, lang) : t("card.kid")}
          </span>
        </div>
        <div className="mt-3 px-0.5">
          <h3 className="text-[15px] leading-snug font-semibold sm:text-base">{title}</h3>
          <p className="mt-0.5 line-clamp-2 hidden text-sm text-muted sm:block">{tagline}</p>
          <p className="mt-1 text-[15px] font-extrabold text-coral-600">{formatPrice(story.price, lang)}</p>
        </div>
      </Link>
      {readable && (
        <Link
          href={`/histoires/${story.slug}/lire`}
          className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[13px] font-extrabold text-night-700 ring-1 ring-ink/10 transition hover:bg-night-50"
        >
          <BookOpen className="size-4" /> {t("reader.read")}
        </Link>
      )}
    </div>
  );
}

/** "3–8 ans" → "3–8 سنوات" en arabe */
export function ageLabel(range: string, lang: "fr" | "ar") {
  return lang === "ar" ? range.replace(/\s*ans?\b/i, " سنوات") : range;
}
