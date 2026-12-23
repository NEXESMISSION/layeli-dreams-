import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Story } from "@prisma/client";
import { cn, formatPrice } from "@/lib/format";
import { getI18n, localizeStory } from "@/i18n/server";
import { storyGender } from "@/lib/catalog";
import { BrandIcon } from "@/components/icons";
import { BookCover } from "./BookCover";
import css from "./stories.module.css";

/** Une histoire à choisir. Toute la carte s'ouvre ; elle montre plus de choses quand elle a la place (stories.module.css). */
export async function StoryCard({ story, sizes, priority = false }: { story: Story; /** la largeur affichée de la couverture */ sizes: string; priority?: boolean }) {
  const { t, lang } = await getI18n();
  const { title, tagline } = localizeStory(story, lang);
  const couples = story.audience === "couples";
  const gender = couples ? null : storyGender(story.slug);
  // l'exemple sur la couverture : le livre porte toujours le prénom de l'enfant
  const name = couples ? `${t("reader.default_p1")} & ${t("reader.default_p2")}` : t(gender === "girl" ? "reader.default_girl" : "reader.default_boy");
  return (
    <Link href={`/histoires/${story.slug}`} className={css.card}>
      <div className={css.in}>
        <div className={css.cover}>
          <BookCover slug={story.slug} lang={lang} title={title} name={name} forLabel={t(couples ? "cu.for" : "book.cover_for")} gender={gender} coverUrl={story.coverUrl} alt={t("card.cover_alt", { title })} priority={priority} sizes={sizes} />
        </div>
        <div className={css.words}>
          {(couples || gender) && (
            <p className={css.who}>
              <BrandIcon name={couples ? "couple" : gender === "girl" ? "girl" : "boy"} className="size-6" />
              <span>
                {t(couples ? "story.for_couples" : gender === "girl" ? "story.for_girl" : "story.for_boy")}
                {!couples && story.ageRange && <span className={css.age}> · {ageLabel(story.ageRange, lang)}</span>}
              </span>
            </p>
          )}
          <h2 className={css.name}>{title}</h2>
          <p className={css.price}>{formatPrice(story.price, lang)}</p>
          <p className={css.say}>{tagline}</p>
          <span className={cn("btn-primary", css.cta)}>
            {t("st.choose")} <ArrowRight className="size-5 rtl:rotate-180" />
          </span>
        </div>
      </div>
    </Link>
  );
}

/** "3–8 ans" → "من 3 إلى 8 سنوات" en arabe (« 3–8 » s'y lirait à l'envers) */
export function ageLabel(range: string, lang: "fr" | "ar") {
  return lang === "ar" ? range.replace(/(\d+)\s*[–-]\s*(\d+)/, "من $1 إلى $2").replace(/\s*ans?\b/i, " سنوات") : range.replace(/ (?=ans?\b)/, "\u00A0");
}
