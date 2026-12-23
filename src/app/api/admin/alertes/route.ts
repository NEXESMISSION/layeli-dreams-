import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { addDevice, alertDevice, DEVICE_COOKIE, removeDevice, rowKey } from "@/lib/alerts";
import { isDevice } from "@/lib/web-push";

/**
 * Les alertes de ce téléphone : `do` = "on" (activer, avec une première alerte), "keep" (à chaque ouverture de l'admin), "test" ou "off".
 * Une adresse fixe et pas une action serveur : l'admin posée sur l'écran d'un téléphone reste ouverte des jours, même après une mise à jour du site.
 */
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return NextResponse.json({ ok: false }, { status: 403 });

  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const { do: what, device } = await req.json().catch(() => ({}));
  if (!isDevice(device) || !["on", "keep", "test", "off"].includes(what)) return NextResponse.json({ ok: false }, { status: 400 });

  if (what === "off") {
    await removeDevice(rowKey(device.endpoint));
    const res = NextResponse.json({ ok: true });
    res.cookies.set(DEVICE_COOKIE, "", { path: "/admin", maxAge: 0 });
    return res;
  }

  // activées seulement si une vraie alerte part vers ce téléphone
  if (what !== "keep") {
    const sent = await alertDevice(device, {
      what: what === "on" ? "C'est activé ✓" : "Essai réussi ✓",
      body: "Vos nouvelles commandes arriveront ici, comme cette alerte.",
      url: "/admin",
      tag: "essai",
    });
    if (sent !== "sent") return NextResponse.json({ ok: false }, { status: 502 });
  }
  await addDevice(user.id, device);
  const res = NextResponse.json({ ok: true });
  // reconnaît cet appareil à la déconnexion (les alertes s'arrêtent avec elle)
  res.cookies.set(DEVICE_COOKIE, rowKey(device.endpoint), {
    path: "/admin",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
