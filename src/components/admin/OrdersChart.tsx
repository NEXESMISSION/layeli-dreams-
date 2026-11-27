/**
 * Commandes par jour (une seule série) : barres fines arrondies en haut,
 * info-bulle au survol / focus, tableau caché pour lecteurs d'écran.
 */
export function OrdersChart({ data }: { data: { label: string; full: string; count: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  const ticks = max <= 4 ? Array.from({ length: max + 1 }, (_, i) => i) : [0, Math.round(max / 2), max];
  const total = data.reduce((n, d) => n + d.count, 0);

  return (
    <figure>
      <div className="flex items-baseline justify-between">
        <figcaption className="text-[15px] font-extrabold">Commandes · 14 derniers jours</figcaption>
        <p className="text-sm text-muted">{total} au total</p>
      </div>

      <div className="relative mt-4 h-40 pl-6" aria-hidden>
        {/* grille discrète */}
        {ticks.map((t) => (
          <div key={t} className="absolute right-0 left-6 border-t border-ink/[0.06]" style={{ bottom: `${(t / max) * 100}%` }}>
            <span className="absolute -top-2 -left-6 w-5 text-right text-[10px] text-muted tabular-nums">{t}</span>
          </div>
        ))}
        <div className="relative flex h-full items-end gap-[3px]">
          {data.map((d, i) => (
            <div key={i} tabIndex={0} className="group relative flex h-full flex-1 items-end outline-none">
              <div
                className="w-full rounded-t-[4px] bg-[#6556c4] transition group-hover:bg-night-700 group-focus:bg-night-700"
                style={{ height: d.count ? `${(d.count / max) * 100}%` : 0, minHeight: d.count ? 4 : 0 }}
              />
              <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-lift group-hover:block group-focus:block">
                <span className="font-extrabold tabular-nums">{d.count}</span> commande{d.count > 1 ? "s" : ""}
                <span className="block text-white/60">{d.full}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1.5 flex gap-[3px] pl-6 text-[10px] text-muted" aria-hidden>
        {data.map((d, i) => (
          <span key={i} className="flex-1 text-center">
            {i % 3 === 0 || i === data.length - 1 ? d.label : ""}
          </span>
        ))}
      </div>

      <table className="sr-only">
        <caption>Commandes par jour, 14 derniers jours</caption>
        <thead>
          <tr><th>Jour</th><th>Commandes</th></tr>
        </thead>
        <tbody>
          {data.map((d, i) => (
            <tr key={i}><td>{d.full}</td><td>{d.count}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
