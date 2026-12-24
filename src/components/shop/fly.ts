import type { useRouter } from "next/navigation";

export const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Un clic sur une couverture : elle s'envole jusqu'à la page de son histoire (`data-book` ici, `data-cover` là-bas). Sinon, le lien s'ouvre comme d'habitude. */
export function fly(e: React.MouseEvent<HTMLElement>, href: string, router: ReturnType<typeof useRouter>) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || !document.startViewTransition || calm()) return;
  const cover = e.currentTarget.querySelector<HTMLElement>("[data-book]");
  if (!cover) return;
  e.preventDefault();
  cover.style.viewTransitionName = "ld-cover";
  const done = () => (cover.style.viewTransitionName = "");
  const flight = document.startViewTransition(
    () =>
      new Promise<void>((ok) => {
        router.push(href);
        // la page est prête d'avance : elle arrive tout de suite. Sinon on n'attend pas plus : elle s'ouvrira sans l'envol
        const t0 = performance.now();
        const look = () => {
          if (!document.querySelector("[data-cover]") && performance.now() - t0 < 450) return void setTimeout(look, 16);
          done();
          ok();
        };
        look();
      }),
  );
  flight.ready.catch(() => {});
  flight.finished.catch(() => {}).finally(done);
}
