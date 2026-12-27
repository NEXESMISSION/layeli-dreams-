import { Pic } from "./Pic";

type P = { className?: string };

/* Logo Layeli Dreams (créé avec ChatGPT — fichiers dans public/brand, originaux dans design/) */

/** L'icône seule : la lune qui tient un livre */
export function LogoMark({ className = "h-10 w-auto" }: P) {
  return <Pic url="/brand/logo-mark.png" sizes="45px" alt="" width={140} height={137} className={className} />;
}

/** Icône + texte « Layeli Dreams » côte à côte (en-tête, pied de page) */
export function Logo({ className = "" }: P) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} dir="ltr">
      <LogoMark className="h-11 w-auto" />
      <Pic url="/brand/logo-word.png" sizes="76px" alt="Layeli Dreams" width={232} height={110} className="h-9 w-auto" />
    </span>
  );
}

/** Logo complet (icône au-dessus du texte) */
export function LogoFull({ className = "w-40" }: P) {
  return <Pic url="/brand/logo.png" sizes="160px" alt="Layeli Dreams" width={330} height={355} loading="lazy" className={`h-auto ${className}`} />;
}

export function WhatsAppIcon({ className = "size-5" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.88-.79-1.48-1.76-1.66-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.48.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.31l-.34-.2-3.57.93.95-3.48-.22-.36a9.43 9.43 0 0 1-1.45-5.03c0-5.2 4.24-9.44 9.45-9.44 2.52 0 4.89.99 6.67 2.77a9.37 9.37 0 0 1 2.76 6.68c0 5.2-4.24 9.44-9.44 9.44m8.04-17.48A11.3 11.3 0 0 0 12.04.7C5.78.7.68 5.8.68 12.06c0 2 .52 3.96 1.52 5.68L.58 23.7l6.1-1.6a11.3 11.3 0 0 0 5.36 1.37h.01c6.26 0 11.36-5.1 11.36-11.36 0-3.04-1.18-5.89-3.32-8.04" />
    </svg>
  );
}

export function InstagramIcon({ className = "size-5" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function FacebookIcon({ className = "size-5" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.86.25-1.45 1.5-1.45h1.55V4.5a20 20 0 0 0-2.26-.12c-2.24 0-3.78 1.37-3.78 3.88v2.24H8v3h2.51V21z" />
    </svg>
  );
}

export function TikTokIcon({ className = "size-5" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M16.6 3h-3.1v12.3a2.6 2.6 0 1 1-2.6-2.6c.27 0 .53.04.78.12V9.65a5.8 5.8 0 0 0-.78-.05 5.7 5.7 0 1 0 5.7 5.7V9.05A7.3 7.3 0 0 0 20.8 10.4V7.3a4.3 4.3 0 0 1-4.2-4.3z" />
    </svg>
  );
}

export function Stars({ className = "" }: P) {
  return (
    <svg viewBox="0 0 120 40" className={className} aria-hidden fill="currentColor">
      <path d="M12 6l1.8 5 5 1.8-5 1.8L12 19.6l-1.8-5-5-1.8 5-1.8z" />
      <path d="M60 2l1.2 3.3 3.3 1.2-3.3 1.2L60 11l-1.2-3.3L55.5 6.5l3.3-1.2z" opacity=".7" />
      <path d="M100 14l2 5.5 5.5 2-5.5 2-2 5.5-2-5.5-5.5-2 5.5-2z" />
      <circle cx="34" cy="28" r="1.8" opacity=".6" />
      <circle cx="82" cy="34" r="1.5" opacity=".6" />
    </svg>
  );
}

/* Nos icônes dessinées (créées avec ChatGPT — planche dans design/icons, découpées par design/icons/cut-sheet.py).
   À mettre sur fond clair : leur contour est indigo. Les boutons gardent des icônes au trait. */
export type BrandIconName =
  | "bag" | "book" | "camera" | "cash" | "chat" | "clock" | "couple" | "crayons" | "eye" | "gift"
  | "heart" | "kid" | "parcel" | "phone" | "pin" | "quill" | "shield" | "success" | "van" | "wand"
  | "boy" | "girl" | "family" | "books" | "house" | "point" | "puzzle";

export function BrandIcon({ name, className = "size-8" }: { name: BrandIconName; className?: string }) {
  // « size-9 » = 36 px, « size-[72px] » = 72 px
  const m = /(?:^|\s)size-(?:(\d+)|\[(\d+)px\])(?:\s|$)/.exec(className);
  const px = m ? (m[1] ? Number(m[1]) * 4 : Number(m[2])) : 64;
  return (
    <Pic
      url={`/icons/${name}.webp`}
      sizes={`${px}px`}
      alt=""
      aria-hidden="true"
      width={256}
      height={256}
      draggable={false}
      className={`inline-block shrink-0 object-contain select-none ${className}`}
    />
  );
}

/* Lili, la petite lune de Layeli Dreams (notre mascotte, créée avec ChatGPT — planche design/icons/lili.png).
   Elle accueille, explique et accompagne le client partout sur le site. */
export type LiliPose = "hello" | "read" | "camera" | "draw" | "explain" | "gift" | "joy" | "sleep";

export function Lili({ pose, className = "size-24", lazy }: { pose: LiliPose; className?: string; lazy?: boolean }) {
  // « size-8 » = 32 px : la petite version suffit
  const px = Number(/(?:^|\s)size-(\d+)(?:\s|$)/.exec(className)?.[1] ?? 60) * 4;
  return (
    <Pic
      loading={lazy ? "lazy" : undefined}
      url={`/lili/${pose}.webp`}
      sizes={`(-webkit-min-device-pixel-ratio: 2.5) ${Math.round(px * 0.67)}px, ${px}px`}
      alt=""
      aria-hidden="true"
      width={480}
      height={480}
      draggable={false}
      className={`inline-block shrink-0 object-contain select-none ${className}`}
    />
  );
}

/** Lili qui parle : la lune + une bulle (titre en gras + petite phrase) */
export function LiliSays({
  pose,
  title,
  children,
  className = "",
  size = "size-20 sm:size-24",
  tone = "white",
}: {
  pose: LiliPose;
  title?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  size?: string;
  tone?: "white" | "lavender";
}) {
  return (
    <div className={`flex items-end gap-2 ${className}`}>
      <Lili pose={pose} className={`${size} -mb-1`} />
      <div
        className={`relative min-w-0 flex-1 rounded-3xl rounded-es-md px-4 py-3 ${tone === "white" ? "bg-white shadow-soft ring-1 ring-ink/5" : "bg-night-50"}`}
      >
        {title && <p className="font-extrabold text-night-800">{title}</p>}
        {children && <div className={`text-[15px] text-ink/75 ${title ? "mt-0.5" : ""}`}>{children}</div>}
      </div>
    </div>
  );
}
