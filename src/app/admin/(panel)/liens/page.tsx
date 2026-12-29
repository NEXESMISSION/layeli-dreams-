import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { LINKS, META_AD_PARAMS, TIKTOK_AD_PARAMS } from "@/lib/links";
import { SITE_URL, absUrl } from "@/lib/site";
import { REAL_VISIT } from "@/lib/sources";
import { Copy } from "@/components/admin/Copy";
import { PageHeader } from "@/components/admin/ui";

export const metadata = { title: "Liens" };

export default async function LinksPage() {
  await requireUser();
  const since = new Date(Date.now() - 30 * 86_400_000);
  const used = await db.visit.groupBy({ by: ["source", "campaign"], where: { startedAt: { gte: since }, ...REAL_VISIT }, _count: true });
  const seen = (l: (typeof LINKS)[number]) => used.filter((u) => u.campaign === l.campaign && u.source.toLowerCase().startsWith(l.source.slice(0, 5))).reduce((n, u) => n + u._count, 0);
  const short = SITE_URL.replace("https://", "");
  const files = [
    { nom: "Catalogue pour Facebook et Instagram", ou: "Commerce Manager → Catalogue → Sources de données → Flux programmé. Se met à jour tout seul.", url: absUrl("/catalogue.xml") },
    { nom: "Plan du site pour Google et Bing", ou: "Search Console et Bing Webmaster → Sitemaps", url: absUrl("/sitemap.xml") },
    { nom: "Résumé pour ChatGPT, Claude, Gemini, Perplexity", ou: "Ils le lisent seuls. Collez-le dans une IA pour qu'elle parle bien de vous.", url: absUrl("/llms.txt") },
  ];
  return (
    <>
      <PageHeader title="Liens" subtitle="Un lien différent par endroit : la page Visiteurs vous dit alors lequel vend." />
      <ul className="a-card divide-y divide-ink/[0.06]">
        {LINKS.map((l) => {
          const n = seen(l);
          return (
            <li key={l.mot} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <div className="min-w-0 flex-1 basis-60">
                <p className="font-extrabold">{l.nom}{n > 0 && <span className="ms-2 text-xs font-bold text-emerald-700">{n} visite{n > 1 ? "s" : ""} en 30 jours</span>}</p>
                <p className="text-xs text-muted">{l.ou}</p>
              </div>
              <span className="font-mono text-[13px] break-all">{short}/go/{l.mot}</span>
              <Copy text={`${SITE_URL}/go/${l.mot}`} />
            </li>
          );
        })}
      </ul>
      <section className="a-card mt-3 space-y-2 p-5 text-sm">
        <h2 className="font-sans text-[15px] font-extrabold tracking-normal">Deux astuces</h2>
        <p><b>Une page précise :</b> ajoutez <span className="font-mono">?p=</span> et la page. <span className="font-mono break-all">{short}/go/story?p=/puzzle</span></p>
        <p><b>Une influenceuse, une boutique :</b> inventez un mot, il marche tout de suite. <span className="font-mono break-all">{short}/go/sarra</span></p>
      </section>
      <section className="a-card mt-3 p-5">
        <h2 className="font-sans text-[15px] font-extrabold tracking-normal">Dans vos publicités</h2>
        <p className="mt-0.5 text-[13px] text-muted">Dans la pub, tout en bas : « Suivi » puis « Paramètres d&apos;URL ». Le nom de la campagne et de la pub arrivent alors dans Visiteurs.</p>
        <div className="mt-3 space-y-3">
          {[["Facebook et Instagram", META_AD_PARAMS], ["TikTok", TIKTOK_AD_PARAMS]].map(([name, text]) => (
            <div key={name} className="flex flex-wrap items-center gap-3 rounded-xl bg-[#f6f5fa] p-3">
              <div className="min-w-0 flex-1 basis-60"><p className="text-sm font-extrabold">{name}</p><p className="font-mono text-xs break-all text-ink/70">{text}</p></div>
              <Copy text={text} />
            </div>
          ))}
        </div>
      </section>
      <section className="a-card mt-3 p-5">
        <h2 className="font-sans text-[15px] font-extrabold tracking-normal">Pour les moteurs, les IA et le catalogue</h2>
        <ul className="mt-2 divide-y divide-ink/[0.06]">
          {files.map((f) => (
            <li key={f.url} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <div className="min-w-0 flex-1 basis-60"><p className="text-sm font-extrabold">{f.nom}</p><p className="text-xs text-muted">{f.ou}</p></div>
              <Copy text={f.url} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
