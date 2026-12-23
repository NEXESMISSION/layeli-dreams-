/* Les alertes de l'admin Layeli : montre l'alerte, et ouvre la commande quand on la touche. Ne garde aucune page. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

const adminPages = async () =>
  (await self.clients.matchAll({ type: "window", includeUncontrolled: true })).filter((c) => new URL(c.url).pathname.startsWith("/admin"));

self.addEventListener("push", (event) => {
  let a = {};
  try {
    a = event.data.json();
  } catch {
    /* une alerte vide reste une alerte */
  }
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(a.title || "Layeli Admin", {
        body: a.body || "Il y a du nouveau dans l'admin.",
        icon: "/brand/admin-192.png",
        badge: "/brand/alerte-96.png",
        ...(a.tag ? { tag: a.tag, renotify: true } : {}),
        data: a.url,
      }),
      // le nombre à traiter, sur l'icône de l'appli
      a.waiting ? self.navigator.setAppBadge?.(a.waiting).catch(() => {}) : null,
      // l'admin déjà ouverte se met à jour toute seule
      adminPages().then((pages) => pages.forEach((p) => p.postMessage("alerte"))),
    ]),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const asked = new URL(event.notification.data || "/admin", self.location.origin);
  const url = asked.origin === self.location.origin ? asked.href : `${self.location.origin}/admin`;
  event.waitUntil(
    (async () => {
      const [page] = await adminPages();
      if (!page) return self.clients.openWindow(url);
      try {
        await page.focus();
        if (page.url !== url) await page.navigate(url);
      } catch {
        await self.clients.openWindow(url);
      }
    })(),
  );
});
