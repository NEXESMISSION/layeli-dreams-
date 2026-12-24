/**
 * La même page simple pour tout ce qu'on vend : une image, le titre et le prix, les champs, un seul bouton.
 * Téléphone : le titre commence en haut de l'image et le prix finit en bas ; la phrase passe dessous, sur toute la largeur, comme le reste.
 * Ordinateur : l'image d'un côté, tout le reste de l'autre, les deux colonnes commencent sur la même ligne.
 * Portable (`bas`) : l'image prend la hauteur qui reste, pour voir les deux boutons sans descendre.
 */
export function ProductLayout({
  back,
  picture,
  more,
  over,
  title,
  text,
  price,
  note,
  children,
}: {
  /** « Retour », en haut */
  back?: React.ReactNode;
  picture: React.ReactNode;
  /** un bouton sous l'image (« Voir l'histoire ») */
  more?: React.ReactNode;
  /** petite ligne au-dessus du titre (« Pour un garçon · 3–8 ans ») */
  over?: React.ReactNode;
  title: string;
  text: string;
  price: string;
  /** petites lignes grises sous le bouton (séparées par \n) */
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="container-wide pt-3 md:pt-8 bas:pt-3" style={back ? ({ "--back": "3.25rem" } as React.CSSProperties) : undefined}>
      {/* ordinateur : au-dessus de l'image seulement, l'autre colonne reste en haut */}
      {back && <div className="relative z-[1] mb-2 w-fit md:-mb-11">{back}</div>}
      <div className="grid grid-cols-[42%_1fr] gap-4 [grid-template-areas:'picture_head'_'text_text'_'more_more'_'form_form'] sm:grid-cols-[34%_1fr] sm:[grid-template-areas:'picture_head'_'more_more'_'form_form'] md:grid-cols-2 md:grid-rows-[auto_auto_1fr] md:gap-x-14 md:gap-y-5 bas:grid-cols-[min(50%-1.75rem,100svh-11.75rem-var(--back,0rem))_minmax(0,1fr)] bas:gap-y-2.5 md:[grid-template-areas:'picture_head'_'picture_form'_'more_form']">
        <div className="self-start [grid-area:picture] md:pt-[var(--back,0px)]">{picture}</div>
        <div className="flex min-w-0 flex-col [grid-area:head]">
          {over}
          {/* portable : le titre et le prix sur la même ligne */}
          <div className="contents bas:flex bas:items-baseline bas:justify-between bas:gap-6">
            <h1 className="text-[clamp(1.15rem,5.8vw,1.55rem)] leading-[1.15] font-semibold text-balance sm:text-3xl md:text-[2.6rem] bas:text-[2.15rem]">{title}</h1>
            <p className="order-1 mt-auto pt-2 text-[1.3rem] leading-none font-extrabold whitespace-nowrap text-coral-600 md:pt-4 md:text-[1.7rem] bas:order-none bas:mt-0 bas:pt-0 bas:text-[1.6rem]">{price}</p>
          </div>
          <p className="mt-1.5 text-[14.5px] leading-snug text-balance text-muted max-sm:hidden md:mt-2 md:text-[17px] bas:mt-1">{text}</p>
        </div>
        <p className="text-[14.5px] leading-snug text-balance text-muted [grid-area:text] sm:hidden">{text}</p>
        {/* devant l'ombre de l'image */}
        {more && <div className="relative z-[1] [grid-area:more] md:self-start">{more}</div>}
        <div className="min-w-0 [grid-area:form]">
          {children}
          {note && <p className="mt-3 text-center text-[13px] leading-relaxed font-bold whitespace-pre-line text-ink/65">{note}</p>}
        </div>
      </div>
    </div>
  );
}
