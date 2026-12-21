import Link from "next/link";
import type { Story } from "@prisma/client";
import { formatPrice } from "@/lib/format";
import { getI18n, localizeStory } from "@/i18n/server";
import { storyGender } from "@/lib/catalog";
import { BrandIcon } from "@/components/icons";

export async function StoryCard({ story, priority = false }: { story: Story; priority?: boolean }) {
  const { t, lang } = await getI18n();
  const { title } = localizeStory(story, lang);
  const couples = story.audience === "couples";
  const gender = couples ? null : storyGender(story.slug);
  return (
    <Link href={`/histoires/${story.slug}`} className="group block">
      <div className="relative overflow-hidden rounded-[22px] bg-sand shadow-soft transition duration-300 group-hover:-translate-y-1 group-hover:shadow-lift">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={story.coverUrl}
          alt={t("card.cover_alt", { title })}
          className="aspect-[2/3] w-full object-cover"
          loading={priority ? "eager" : "lazy"}
        />
        {(couples || gender) && (
          <span className="chip absolute start-2.5 top-2.5 gap-1 bg-white/95 ps-1 text-night-700 backdrop-blur">
            <BrandIcon name={couples ? "couple" : gender === "girl" ? "girl" : "boy"} className="size-6" />
            {couples ? t("card.couple") : t(gender === "girl" ? "story.for_girl" : "story.for_boy")}
          </span>
        )}
      </div>
      <h3 className="mt-3 px-0.5 text-[15px] leading-snug font-semibold sm:text-base">{title}</h3>
      <p className="mt-0.5 px-0.5 text-[15px] font-extrabold text-coral-600">{formatPrice(story.price, lang)}</p>
    </Link>
  );
}

/** "3–8 ans" → "3–8 سنوات" en arabe */
export function ageLabel(range: string, lang: "fr" | "ar") {
  return lang === "ar" ? range.replace(/\s*ans?\b/i, " سنوات") : range;
}
