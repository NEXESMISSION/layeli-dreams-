import type { Lang } from "@/i18n/dict";
import { coverV2, type CoverTitle } from "@/content/books-v2";
import { personalize } from "@/content/stories/types";
import { cn, frTypo } from "@/lib/format";
import { COVER_SIZES } from "@/lib/images";
import { Pic } from "../Pic";

/** La largeur d'une ligne, en centièmes de la taille du texte : un prénom en « س » ou en « M » prend deux fois plus de place qu'un autre (mesuré dans nos deux polices) */
const WIDE: [string, number][] = [["سش", 148], ["صض", 144], ["طظ", 116], ["عغ", 94], ["جحخه", 94], ["ءم", 90], ["فقك", 77], ["بتثنيىئل", 53], ["دذوؤة", 36], ["رز", 20], ["اأإآ", 14], ["mMWOQHD", 80], ["wNRKGCBUXAPT", 65], ["EFLSYVZJ", 57], ["fijltI", 27], ["rs", 38], ["’!, -", 20]];
const EM = new Map(WIDE.flatMap(([l, w]) => [...l].map((c) => [c, w] as const)));
const wide = (line: string) => [...line].reduce((n, c) => n + (/\p{M}/u.test(c) ? 0 : c === " " ? 28 : (EM.get(c) ?? 49)), 0);

/** Le titre dessiné sur l'image, le prénom de l'enfant en or. Mêmes mesures que le livre imprimé (design/books-v2/couverture.mjs) : 1 cqw = 2 mm. */
function Title({ c, name, gender, rtl }: { c: CoverTitle; name: string; gender: "boy" | "girl"; rtl: boolean }) {
  const lines = c.lines.map((l) => personalize(rtl ? l : frTypo(l), { name, gender }).replace(/'/g, "’"));
  // un prénom long réduit le titre, il ne déborde jamais
  const size = Math.min(c.size, (rtl ? 8600 : 7800) / Math.max(...lines.map(wide)));
  return (
    <div aria-hidden className="absolute inset-x-[5%] text-center font-display text-[#FFF3D6]" style={{ top: `${c.top}%`, textShadow: "0 .2cqw 1.6cqw rgb(10 10 40 / .45)" }}>
      <p className={cn("m-0 whitespace-nowrap", rtl ? "leading-[1.16] font-extrabold" : "leading-[1.03] font-semibold tracking-tight")} style={{ fontSize: `${size.toFixed(2)}cqw` }}>
        {lines.map((l) => {
          const k = l.indexOf(name);
          return <span key={l} className="block">{k < 0 ? l : <>{l.slice(0, k)}<span key={name} className="cover-name text-gold">{name}</span>{l.slice(k + name.length)}</>}</span>;
        })}
      </p>
      {c.small && <p className={cn("m-0 leading-[1.2]", rtl ? "mt-[.2cqw] font-bold" : "mt-[1.5cqw] font-semibold")} style={{ fontSize: `${c.smallSize}cqw` }}>{c.small}</p>}
    </div>
  );
}

/**
 * La couverture d'un livre, carrée comme le vrai livre (20 × 20 cm) : l'image, le titre et le prénom de l'enfant.
 * La même partout : accueil, cartes, page du livre, première page de « Voir l'histoire ».
 * Tout est en proportion de la largeur (cqw) : elle reste juste, petite ou grande.
 */
export function BookCover({
  slug,
  lang,
  title,
  name,
  forLabel,
  gender,
  coverUrl,
  alt = "",
  priority = false,
  sizes = COVER_SIZES,
  bare = false,
  className,
}: {
  slug: string;
  lang: Lang;
  title: string;
  name: string;
  /** une histoire sans couverture dessinée : le mot devant le prénom (« pour Adam », « البطل آدم », « البطلة لينا ») */
  forLabel: string;
  gender?: "boy" | "girl" | null;
  coverUrl: string;
  alt?: string;
  priority?: boolean;
  /** la largeur affichée, pour ne charger que la bonne taille */
  sizes?: string;
  /** sans le logo : petite, au milieu de beaucoup d'autres */
  bare?: boolean;
  className?: string;
}) {
  const v2 = coverV2(slug);
  const rtl = lang === "ar";
  const who = { name, gender: gender ?? "boy" };
  const loading = priority ? "eager" : "lazy";

  return (
    <div className={cn("@container relative aspect-square w-full overflow-hidden bg-night-900", className)}>
      <Pic
        url={v2?.img ?? coverUrl}
        sizes={sizes}
        priority={priority}
        loading={loading}
        alt={alt}
        draggable={false}
        className={cn("absolute inset-0 size-full object-cover", !v2 && "object-[50%_40%]")}
      />
      {v2 ? (
        <>
          <Title c={v2[lang]} rtl={rtl} {...who} />
          {!bare && <Pic url="/brand/logo-clair.png" sizes="57px" alt="" loading={loading} draggable={false} className="absolute bottom-[3.4%] left-[3.6%] w-[10.5%]" />}
        </>
      ) : (
        <div aria-hidden className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night-900/90 via-night-900/55 to-transparent px-[8%] pt-[20%] pb-[6%] text-center text-white">
          <p className={cn("m-0 font-display text-[7.2cqw] text-balance", rtl ? "leading-[1.25] font-extrabold" : "leading-[1.12] font-semibold")}>{title}</p>
          <p className="m-0 mt-[1.6%] text-[4.4cqw] font-bold text-gold">
            {personalize(forLabel, who)} <span className="font-display leading-none" style={{ fontSize: `${Math.min(7.2, (rtl ? 78 : 66) / Math.max(1, name.length))}cqw` }}>{name}</span>
          </p>
        </div>
      )}
    </div>
  );
}
