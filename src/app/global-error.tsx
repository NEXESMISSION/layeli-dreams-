"use client";

/** La panne la plus grave : même la mise en page n'a pas pu se charger. Tout est écrit ici, rien d'autre à aller chercher. */
export default function GlobalError() {
  return (
    <html lang="fr">
      <body style={{ margin: 0, minHeight: "100dvh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, padding: 24, boxSizing: "border-box", textAlign: "center", background: "#fff8ee", color: "#1e1b3a", fontFamily: "system-ui, sans-serif" }}>
        <title>Layeli Dreams</title>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/logo-330.webp" alt="Layeli Dreams" width={150} />
        <h1 style={{ margin: "18px 0 0", fontSize: 24 }}>La page ne répond pas</h1>
        <p lang="ar" dir="rtl" style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>الصفحة لا تستجيب</p>
        <button type="button" onClick={() => window.location.reload()} style={{ marginTop: 18, minHeight: 52, padding: "0 26px", border: 0, borderRadius: 99, background: "#2a2463", color: "#fff", font: "700 16px system-ui, sans-serif" }}>
          Réessayer · أعيدوا المحاولة
        </button>
      </body>
    </html>
  );
}
