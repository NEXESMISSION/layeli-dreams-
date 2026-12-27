import Link from "next/link";
import { notFound } from "next/navigation";
import { Download, MapPin, Phone, StickyNote, Truck, User as UserIcon, ExternalLink } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { publicTrackingUrl } from "@/lib/courier";
import { ORDER_STATUSES, STATUS_LABELS, GOVERNORATES, GOVERNORATES_AR, isBook, type OrderStatus, type StickerPack } from "@/lib/constants";
import { elide } from "@/i18n/dict";
import { formatDate, formatPrice, millimesToDt, prettyPhone, telLink, whatsappLink, cn } from "@/lib/format";
import { childLabel, PARENTS_WORDS, parsePersonalization, personalizationLines, STICKER_WORDS } from "@/lib/orders";
import { PageHeader, StatusBadge } from "@/components/admin/ui";
import { FieldError, StatefulForm, SubmitButton } from "@/components/admin/forms";
import { Journey, spell } from "@/components/admin/Journey";
import { WhatsAppIcon } from "@/components/icons";
import { Pic } from "@/components/Pic";
import { STICKERS_PICTURE } from "@/lib/images";
import {
  addOrderNote,
  assignOrder,
  deleteOrder,
  saveTracking,
  sendOrderToCourier,
  syncCourierStatus,
  updateOrderDetails,
  updateOrderStatus,
} from "@/app/admin/actions";

export const metadata = { title: "Commande" };

const FLOW: OrderStatus[] = ["new", "confirmed", "preview", "in_production", "ready", "shipped", "delivered"];
const NEXT_LABEL: Partial<Record<OrderStatus, string>> = {
  new: "Confirmer la commande",
  confirmed: "Aperçu envoyé sur WhatsApp",
  preview: "Aperçu validé : lancer l'impression",
  in_production: "Marquer comme prête",
  ready: "Marquer comme expédiée",
  shipped: "Marquer comme livrée",
};

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const [order, team, settings] = await Promise.all([
    db.order.findUnique({
      where: { id },
      include: {
        items: { include: { photos: true, story: { select: { coverUrl: true, slug: true, custom: true } } } },
        events: { orderBy: { createdAt: "desc" }, include: { user: { select: { name: true } } } },
      },
    }),
    db.user.findMany({ where: { active: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    getSettings(),
  ]);
  if (!order) notFound();
  // toutes les visites de la personne avant sa commande (un numéro au hasard, rangé avec la commande)
  const own = await db.visit.findFirst({ where: { orderCode: order.code }, select: { visitor: true } });
  const [visits, names] = own ? await Promise.all([db.visit.findMany({ where: { visitor: own.visitor, startedAt: { lte: new Date(+order.createdAt + 60_000) } }, orderBy: { startedAt: "desc" }, take: 6, include: { hits: { orderBy: { at: "asc" }, take: 120 } } }), db.story.findMany({ where: {}, select: { slug: true, title: true } })]) : [[], []];
  const titles = new Map([...names.map((x) => [x.slug, x.title] as const), ["puzzle-photo", "Puzzle photo"], ["pack-stickers", "Pack de stickers"]]);

  const status = order.status as OrderStatus;
  const idx = FLOW.indexOf(status);
  const next = idx >= 0 && idx < FLOW.length - 1 ? FLOW[idx + 1] : null;
  const place = [...new Set([order.city, order.governorate])].join(", ");
  const firstName = order.customerName.split(" ")[0];
  const arabic = order.lang === "ar";
  const hasPuzzle = order.items.some((i) => i.audience === "puzzle");
  const hasStickers = order.items.some((i) => i.audience === "stickers");
  const hasBook = order.items.some((i) => isBook(i.audience));
  // la langue du livre est choisie sur le site ; une commande d'avant ce choix : on la demande avec l'adresse
  const askLang = order.items.some((i) => isBook(i.audience) && !parsePersonalization(i.personalization).lang);
  // un pack pour plusieurs enfants : qui a quoi, d'un coup d'œil
  const children = new Map<string, string[]>();
  for (const i of order.items) {
    if (i.audience !== "kids") continue;
    const who = childLabel(parsePersonalization(i.personalization)) || "Sans prénom";
    children.set(who, [...(children.get(who) ?? []), i.storyTitle]);
  }
  const waConfirm = arabic
    ? `مرحبًا ${firstName} 👋 معكم ${settings.shopName}. استلمنا طلبكم ${order.code} (${formatPrice(order.total, "ar")}، الدفع عند الاستلام). هل يمكنكم تأكيد العنوان: ${order.address}، ${order.city === order.governorate ? "" : `${order.city}، `}${GOVERNORATES_AR[order.governorate as keyof typeof GOVERNORATES_AR] ?? order.governorate}؟${askLang ? " والقصة، تريدونها بالعربية أم بالفرنسية؟" : ""}`
    : `Bonjour ${firstName} 👋 C'est ${settings.shopName}. Nous avons bien reçu votre commande ${order.code} (${formatPrice(order.total)}, paiement à la livraison). Pouvez-vous nous confirmer l'adresse : ${order.address}, ${place} ?${askLang ? " Et le livre, vous le voulez en français ou en arabe ?" : ""}`;
  // Règle Layeli : on montre le livre sur WhatsApp et on n'imprime qu'après le « OK » du client
  const heroNames = [
    ...new Set(
      order.items
        .filter((i) => isBook(i.audience))
        .map((i) => {
          const p = parsePersonalization(i.personalization);
          return p.partnerName ? `${p.heroName} & ${p.partnerName}` : p.heroName;
        })
        .filter(Boolean),
    ),
  ].join(arabic ? " و" : " et ");
  // ce qu'on montre dans l'aperçu : le livre, le puzzle, les stickers
  const shown = arabic
    ? [hasBook && `قصة ${heroNames}`, hasPuzzle && "الـ Puzzle الخاص بكم", hasStickers && "الـ Stickers الخاصة بكم"].filter(Boolean).join(" و")
    : [hasBook && elide("du livre de {name}", heroNames).replace("{name}", () => heroNames), hasPuzzle && "de votre puzzle", hasStickers && "de vos stickers"].filter(Boolean).join(" et ");
  const waPreview = arabic
    ? `مرحبًا ${firstName} 🌙 معكم ${settings.shopName}. إليكم معاينة ${shown} (الطلب ${order.code}). إن أعجبتكم، أجيبونا بـ«نعم» لنبدأ الطباعة. التوصيل خلال بضعة أيام، والدفع عند الاستلام.`
    : `Bonjour ${firstName} 🌙 C'est ${settings.shopName}. Voici l'aperçu ${shown} (commande ${order.code}). Si tout vous plaît, répondez « OK » et on lance l'impression. Livraison en quelques jours, paiement à la livraison.`;
  const showPreview = status === "confirmed" || status === "preview";
  const trackingLink = publicTrackingUrl(settings.courierTrackingUrl, order.trackingNumber);
  const itemsCount = order.items.reduce((n, i) => n + i.quantity, 0);
  // le sous-total enregistré est celui qu'elle paie : la différence avec les prix, c'est la remise du pack
  const discount = order.items.reduce((n, i) => n + i.unitPrice * i.quantity, 0) - order.subtotal;
  const allPhotos = new Map(order.items.flatMap((i) => i.photos).map((p) => [p.id, p]));

  return (
    <>
      <PageHeader
        back={{ href: "/admin/commandes", label: "Commandes" }}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {order.code} <StatusBadge status={order.status} className="text-sm" />
            <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-extrabold ring-1 ring-inset", arabic ? "bg-amber-50 text-amber-800 ring-amber-200" : "bg-sky-50 text-sky-800 ring-sky-200")}>
              {arabic ? "Client en arabe — appeler en arabe" : "Client en français"}
            </span>
          </span>
        }
        subtitle={`Passée le ${formatDate(order.createdAt)} · ${itemsCount} article${itemsCount > 1 ? "s" : ""} · ${formatPrice(order.total)}`}
      />

      {/* Actions rapides */}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:flex">
        <a href={telLink(order.phone)} className="a-btn-primary min-h-12">
          <Phone className="size-4" /> Appeler
        </a>
        <a href={whatsappLink(order.phone, waConfirm)} target="_blank" rel="noopener noreferrer" className="a-btn min-h-12 bg-[#25D366] text-white hover:brightness-95">
          <WhatsAppIcon className="size-4" /> WhatsApp
        </a>
        {showPreview && (
          <a href={whatsappLink(order.phone, waPreview)} target="_blank" rel="noopener noreferrer" className="a-btn col-span-2 min-h-12 bg-fuchsia-600 text-white hover:brightness-95">
            <WhatsAppIcon className="size-4" /> Envoyer l&apos;aperçu
          </a>
        )}
      </div>
      {showPreview && (
        <p className="-mt-2 mb-4 rounded-xl bg-fuchsia-50 px-4 py-2.5 text-sm font-semibold text-fuchsia-900">
          Avant d&apos;imprimer : envoyez les pages du livre (ou le puzzle, ou les stickers) sur WhatsApp avec ce message, puis passez la commande à « Aperçu envoyé ». On imprime seulement après le « OK » du client.
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_360px] lg:items-start">
        <div className="space-y-4">
          {/* Statut */}
          <section className="a-card p-5">
            <h2 className="font-sans text-[15px] font-extrabold">Avancement</h2>
            <ol className="mt-4 flex items-center gap-1" aria-label="Étapes">
              {FLOW.map((s, i) => (
                <li key={s} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className={cn("h-1.5 w-full rounded-full", status !== "cancelled" && i <= idx ? "bg-emerald-500" : "bg-ink/10")} />
                  <span className={cn("hidden text-center text-[11px] font-bold sm:block", i === idx ? "text-ink" : "text-muted")}>{STATUS_LABELS[s]}</span>
                </li>
              ))}
            </ol>
            <div className="mt-4 flex flex-wrap gap-2">
              {next && status !== "cancelled" && (
                <form action={updateOrderStatus} className="flex-1 sm:flex-none">
                  <input type="hidden" name="orderId" value={order.id} />
                  <input type="hidden" name="status" value={next} />
                  <SubmitButton className="a-btn-primary min-h-11 w-full">{NEXT_LABEL[status]} →</SubmitButton>
                </form>
              )}
              <form action={updateOrderStatus} className="flex flex-1 gap-2 sm:flex-none">
                <input type="hidden" name="orderId" value={order.id} />
                <label htmlFor="status-select" className="sr-only">Changer le statut</label>
                <select id="status-select" name="status" defaultValue={order.status} className="a-field min-h-11 flex-1 py-2 sm:w-48">
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                  ))}
                </select>
                <SubmitButton className="a-btn-ghost min-h-11">OK</SubmitButton>
              </form>
            </div>
          </section>

          {/* Articles */}
          <section className="a-card divide-y divide-ink/[0.06]">
            <h2 className="px-5 pt-5 pb-3 font-sans text-[15px] font-extrabold">Articles commandés</h2>
            {children.size > 1 && (
              <ul className="space-y-1 bg-night-50 px-5 py-3 text-sm">
                {[...children].map(([who, titles]) => <li key={who}><b>{who}</b> : {titles.join(", ")}</li>)}
              </ul>
            )}
            {order.items.map((item) => {
              const p = parsePersonalization(item.personalization);
              const lines = personalizationLines(p, item.audience);
              // les mêmes photos pour plusieurs articles du même enfant : elles sont rangées dans le premier
              const photos = [...item.photos, ...(p.sharedPhotos ?? "").split(",").flatMap((id) => allPhotos.get(id) ?? [])];
              const isCustom = item.story?.custom || Boolean(p.idea);
              const isPuzzle = item.audience === "puzzle";
              const isStickers = item.audience === "stickers";
              const cover = isStickers ? STICKERS_PICTURE(p.pack as StickerPack | undefined) : isPuzzle ? "/puzzle/boite-fr.webp" : item.story?.coverUrl;
              return (
                <div key={item.id} className="p-5">
                  <div className="flex gap-4">
                    {cover && <Pic url={cover} sizes="80px" alt="" className={cn("shrink-0 rounded-lg object-cover", isPuzzle || isStickers ? "size-20" : "h-20 w-[60px]")} />}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-extrabold">
                          {item.storyTitle}
                          {isCustom && (
                            <span className="ms-2 rounded-full bg-night-800 px-2 py-0.5 align-middle text-[11px] font-extrabold text-white">
                              ✨ Sur mesure · {item.audience === "couples" ? "couple" : "enfant"}
                            </span>
                          )}
                        </p>
                        <p className="shrink-0 text-sm font-extrabold tabular-nums">
                          {item.quantity} × {formatPrice(item.unitPrice)}
                        </p>
                      </div>
                      {p.idea && (
                        <div className="mt-2 rounded-xl bg-gold/15 px-3 py-2.5 text-sm" dir="auto">
                          <p className="mb-0.5 text-xs font-extrabold tracking-wide text-amber-800 uppercase">Idée du client</p>
                          <p className="whitespace-pre-line">{p.idea}</p>
                        </div>
                      )}
                      {(item.audience === "kids" || isStickers) && p.dedication && (
                        <div className="mt-2 rounded-xl bg-gold/15 px-3 py-2.5 text-sm">
                          <p className="mb-0.5 text-xs font-extrabold tracking-wide text-amber-800 uppercase">{isStickers ? STICKER_WORDS : PARENTS_WORDS}</p>
                          <p dir="auto" className="text-[15px] leading-relaxed font-semibold whitespace-pre-line">{p.dedication}</p>
                        </div>
                      )}
                      <dl className="mt-2 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
                        {lines.map((l) => (
                          <div key={l.label} className={l.label === "Dédicace" || l.label === PARENTS_WORDS ? "sm:col-span-2" : ""}>
                            <dt className="inline text-muted">{l.label} : </dt>
                            <dd className="inline font-semibold">{l.value}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </div>
                  <div className="mt-4">
                    <p className="mb-2 text-xs font-extrabold tracking-wide text-muted uppercase">Photos du client ({photos.length})</p>
                    <div className="flex flex-wrap gap-2">
                      {photos.map((p, i) => (
                        <div key={p.id} className="group relative">
                          <a href={`/admin/photos/${p.id}`} target="_blank" rel="noopener noreferrer">
                            {/hei[cf]/.test(p.mimeType) ? (
                              // photo d'iPhone : Chrome et Edge ne savent pas l'afficher
                              <span className="flex size-28 items-start justify-center rounded-xl bg-ink/5 p-2 text-center text-xs font-bold text-muted ring-1 ring-ink/10">Photo d&apos;iPhone (HEIC) : téléchargez-la pour la voir</span>
                            ) : (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={`/admin/photos/${p.id}?petite=1`} alt={`Photo ${i + 1}`} loading="lazy" className="size-28 rounded-xl bg-ink/5 object-cover ring-1 ring-ink/10" />
                            )}
                          </a>
                          <a
                            href={`/admin/photos/${p.id}?download=1`}
                            className="absolute right-1.5 bottom-1.5 flex size-8 items-center justify-center rounded-lg bg-white/95 text-ink shadow"
                            aria-label={`Télécharger la photo ${i + 1}`}
                            title="Télécharger"
                          >
                            <Download className="size-4" />
                          </a>
                        </div>
                      ))}
                      {photos.length === 0 && <p className="text-sm text-muted">Aucune photo.</p>}
                      {isPuzzle && photos[0] && parsePersonalization(item.personalization).format && (
                        <figure className="ms-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={`/admin/photos/${photos[0].id}?petite=1`}
                            alt="Cadrage choisi par le client"
                            loading="lazy"
                            className="h-28 rounded-xl object-cover ring-2 ring-coral-400"
                            style={{ aspectRatio: p.format === "portrait" ? "20 / 29" : "29 / 20", objectPosition: (p.crop ?? "50,50").split(",").map((v) => `${v}%`).join(" ") }}
                          />
                          <figcaption className="mt-1 text-xs font-bold text-muted">Cadrage à imprimer</figcaption>
                        </figure>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            <dl className="space-y-1 px-5 py-4 text-sm">
              {discount > 0 && <div className="flex justify-between font-bold text-emerald-700"><dt>Remise pack</dt><dd className="tabular-nums">{formatPrice(-discount)}</dd></div>}
              <div className="flex justify-between text-muted"><dt>Sous-total</dt><dd className="tabular-nums">{formatPrice(order.subtotal)}</dd></div>
              <div className="flex justify-between text-muted"><dt>Livraison</dt><dd className="tabular-nums">{order.deliveryFee ? formatPrice(order.deliveryFee) : "Gratuite"}</dd></div>
              <div className="flex justify-between text-base font-extrabold"><dt>À encaisser</dt><dd className="tabular-nums">{formatPrice(order.total)}</dd></div>
            </dl>
          </section>

          {/* Historique & notes */}
          {visits.length > 0 && (
            <section className="a-card p-5">
              <h2 className="font-sans text-[15px] font-extrabold tracking-normal">Comment cette commande est arrivée</h2>
              <p className="mt-0.5 text-sm text-muted">
                {visits.length > 1 ? `${visits.length} visites avant de commander. ` : "Commandé dès la première visite. "}
                D&apos;abord par <b className="text-ink">{visits.at(-1)!.source}{visits.at(-1)!.campaign ? ` · ${visits.at(-1)!.campaign}` : ""}</b>
              </p>
              <div className="mt-3 space-y-2">
                {visits.map((v, i) => (
                  <details key={v.id} open={i === 0}>
                    <summary className="cursor-pointer py-1 text-sm font-bold">{formatDate(v.startedAt)} · {v.source} · {spell(v.seconds)}</summary>
                    <div className="pt-1.5 pb-2"><Journey visit={v} titles={titles} /></div>
                  </details>
                ))}
              </div>
            </section>
          )}

          <section className="a-card p-5">
            <h2 className="flex items-center gap-2 font-sans text-[15px] font-extrabold"><StickyNote className="size-4 text-night-400" /> Notes & historique</h2>
            <form action={addOrderNote} className="mt-3 flex gap-2">
              <input type="hidden" name="orderId" value={order.id} />
              <label htmlFor="note" className="sr-only">Note interne</label>
              <input id="note" name="note" placeholder="Ajouter une note interne (ex : client rappelé, veut livraison samedi)" className="a-field" maxLength={1000} />
              <SubmitButton className="a-btn-primary shrink-0">Ajouter</SubmitButton>
            </form>
            <ol className="mt-4 space-y-3">
              {order.events.map((e) => (
                <li key={e.id} className="flex gap-3 text-sm">
                  <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", e.type === "note" ? "bg-gold" : e.type === "status" ? "bg-night-500" : e.type === "courier" ? "bg-sky-500" : "bg-ink/20")} />
                  <div>
                    <p className={e.type === "note" ? "font-semibold" : ""}>{e.message}</p>
                    <p className="text-xs text-muted">{formatDate(e.createdAt)}{e.user ? ` · ${e.user.name}` : ""}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="space-y-4">
          {/* Client */}
          <section className="a-card p-5">
            <h2 className="flex items-center gap-2 font-sans text-[15px] font-extrabold"><UserIcon className="size-4 text-night-400" /> Client</h2>
            <p className="mt-3 font-extrabold">{order.customerName}</p>
            <p className="mt-1 text-sm">
              <a href={telLink(order.phone)} className="font-bold text-night-600">{prettyPhone(order.phone)}</a>
              {order.phone2 && <> · <a href={telLink(order.phone2)} className="font-bold text-night-600">{prettyPhone(order.phone2)}</a></>}
            </p>
            {order.email && <p className="mt-1 text-sm text-muted">{order.email}</p>}
            <p className="mt-3 flex gap-2 text-sm">
              <MapPin className="mt-0.5 size-4 shrink-0 text-muted" />
              <span>{order.address}<br />{place}</span>
            </p>
            {order.notes && <p className="mt-3 rounded-xl bg-gold/15 px-3 py-2 text-sm">💬 {order.notes}</p>}

            <details className="mt-4 group">
              <summary className="cursor-pointer text-sm font-bold text-night-600">Modifier les coordonnées</summary>
              <StatefulForm action={updateOrderDetails} className="mt-3 space-y-3">
                <input type="hidden" name="orderId" value={order.id} />
                <Input label="Nom" name="customerName" defaultValue={order.customerName} />
                <div className="grid grid-cols-2 gap-2">
                  <Input label="Téléphone" name="phone" defaultValue={order.phone} />
                  <Input label="Téléphone 2" name="phone2" defaultValue={order.phone2 ?? ""} />
                </div>
                <Input label="Email" name="email" defaultValue={order.email ?? ""} />
                <div>
                  <label className="a-label" htmlFor="governorate">Gouvernorat</label>
                  <select id="governorate" name="governorate" defaultValue={order.governorate} className="a-field">
                    {GOVERNORATES.map((g) => <option key={g}>{g}</option>)}
                  </select>
                </div>
                <Input label="Ville" name="city" defaultValue={order.city} />
                <Input label="Adresse" name="address" defaultValue={order.address} />
                <Input label="Remarque client" name="notes" defaultValue={order.notes ?? ""} />
                <Input label="Frais de livraison (DT)" name="deliveryFee" defaultValue={millimesToDt(order.deliveryFee)} inputMode="decimal" />
                <SubmitButton className="a-btn-primary w-full">Enregistrer</SubmitButton>
              </StatefulForm>
            </details>
          </section>

          {/* Livraison */}
          <section className="a-card p-5" id="livraison">
            <h2 className="flex items-center gap-2 font-sans text-[15px] font-extrabold"><Truck className="size-4 text-night-400" /> Livraison</h2>
            {order.trackingNumber ? (
              <div className="mt-3 rounded-xl bg-[#f6f5fa] p-3 text-sm">
                <p className="text-muted">{order.courierName || "Livreur"}</p>
                <p className="font-extrabold">Suivi : {order.trackingNumber}</p>
                {order.courierStatus && <p className="mt-0.5">Statut livreur : <strong>{order.courierStatus}</strong></p>}
                {order.courierSyncedAt && <p className="text-xs text-muted">Mis à jour {formatDate(order.courierSyncedAt)}</p>}
                {trackingLink && (
                  <a href={trackingLink} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 font-bold text-night-600">
                    Ouvrir chez le livreur <ExternalLink className="size-3.5" />
                  </a>
                )}
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted">Pas encore envoyé au livreur.</p>
            )}

            {settings.courierMode === "api" && (
              <div className="mt-3 grid gap-2">
                {!order.trackingNumber ? (
                  <StatefulForm action={sendOrderToCourier}>
                    <input type="hidden" name="orderId" value={order.id} />
                    <SubmitButton className="a-btn-primary w-full" confirm={`Créer le colis chez ${settings.courierName || "le livreur"} pour ${formatPrice(order.total)} à encaisser ?`}>
                      <Truck className="size-4" /> Envoyer au livreur
                    </SubmitButton>
                  </StatefulForm>
                ) : (
                  <StatefulForm action={syncCourierStatus}>
                    <input type="hidden" name="orderId" value={order.id} />
                    <SubmitButton className="a-btn-ghost w-full">Actualiser le statut livreur</SubmitButton>
                  </StatefulForm>
                )}
              </div>
            )}

            <details className="mt-3" open={settings.courierMode === "manual" && !order.trackingNumber}>
              <summary className="cursor-pointer text-sm font-bold text-night-600">
                {order.trackingNumber ? "Modifier le n° de suivi" : "Saisir le n° de suivi à la main"}
              </summary>
              <form action={saveTracking} className="mt-3 space-y-2">
                <input type="hidden" name="orderId" value={order.id} />
                <Input label="Société" name="courierName" defaultValue={order.courierName ?? settings.courierName} />
                <Input label="N° de suivi" name="trackingNumber" defaultValue={order.trackingNumber ?? ""} placeholder="Collez le code du bordereau" />
                <SubmitButton className="a-btn-primary w-full">Enregistrer</SubmitButton>
                <p className="text-xs text-muted">Le statut passe automatiquement à « Expédiée ».</p>
              </form>
            </details>
          </section>

          {/* Assignation */}
          <section className="a-card p-5">
            <h2 className="font-sans text-[15px] font-extrabold">Responsable</h2>
            <form action={assignOrder} className="mt-3 flex gap-2">
              <input type="hidden" name="orderId" value={order.id} />
              <label htmlFor="assign" className="sr-only">Assigner à</label>
              <select id="assign" name="assignedToId" defaultValue={order.assignedToId ?? ""} className="a-field">
                <option value="">Personne</option>
                {team.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}{m.id === user.id ? " (moi)" : ""}</option>
                ))}
              </select>
              <SubmitButton className="a-btn-ghost shrink-0">OK</SubmitButton>
            </form>
          </section>

          {user.role === "admin" && (
            <form action={deleteOrder} className="px-1">
              <input type="hidden" name="orderId" value={order.id} />
              <SubmitButton className="a-btn-danger w-full" confirm={`Supprimer définitivement la commande ${order.code} ? Cette action est irréversible.`}>
                Supprimer la commande
              </SubmitButton>
            </form>
          )}
          <Link href="/admin/commandes" className="block text-center text-sm font-bold text-muted lg:hidden">← Retour aux commandes</Link>
        </div>
      </div>
    </>
  );
}

function Input({ label, name, ...rest }: { label: string; name: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={`f-${name}`} className="a-label">{label}</label>
      <input id={`f-${name}`} name={name} className="a-field" {...rest} />
      <FieldError name={name} />
    </div>
  );
}
