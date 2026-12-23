import { createCipheriv, createECDH, createHmac, createPrivateKey, hkdfSync, randomBytes, sign, type KeyObject } from "node:crypto";

/**
 * Envoyer une alerte à un téléphone (norme « Web Push »), sans compte ni service en plus.
 * Le texte est chiffré ici pour ce téléphone (RFC 8291) : Google et Apple le transportent sans pouvoir le lire.
 */
export type Device = { endpoint: string; p256dh: string; auth: string };

const b64 = (b: Uint8Array) => Buffer.from(b).toString("base64url");
const hmac = (key: Uint8Array, data: Uint8Array) => createHmac("sha256", key).update(data).digest();

/** Les transporteurs des navigateurs : Chrome et Samsung, Safari, Edge, Firefox. Jamais une autre adresse. */
const CARRIERS = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.apple\.com|([\w-]+\.)*notify\.windows\.com|([\w-]+\.)*push\.services\.mozilla\.com)$/;

export function isDevice(d: Partial<Device> | null | undefined): d is Device {
  if (!d || typeof d.endpoint !== "string" || d.endpoint.length > 2000 || typeof d.p256dh !== "string" || typeof d.auth !== "string") return false;
  const url = URL.canParse(d.endpoint) ? new URL(d.endpoint) : null;
  const key = Buffer.from(d.p256dh, "base64url");
  return url?.protocol === "https:" && !url.port && CARRIERS.test(url.hostname) && key.length === 65 && key[0] === 4 && Buffer.from(d.auth, "base64url").length === 16;
}

const ORDER = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n; // courbe P-256
let keys: { pub: string; priv: KeyObject } | null = null;

/** La signature du site, calculée à partir de AUTH_SECRET : toujours la même, rien à ajouter sur Vercel */
function siteKeys() {
  if (keys) return keys;
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET manquant ou trop court");
  const seed = BigInt("0x" + Buffer.from(hkdfSync("sha256", secret, "", "layeli-alertes-v1", 48)).toString("hex"));
  const d = Buffer.from(((seed % (ORDER - 1n)) + 1n).toString(16).padStart(64, "0"), "hex");
  const ecdh = createECDH("prime256v1");
  ecdh.setPrivateKey(d);
  const pub = ecdh.getPublicKey();
  const priv = createPrivateKey({ key: { kty: "EC", crv: "P-256", d: b64(d), x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33)) }, format: "jwk" });
  return (keys = { pub: b64(pub), priv });
}

/** Donnée au téléphone quand on active les alertes : il n'acceptera que celles signées par le site */
export const pushKey = () => siteKeys().pub;

/** Le jeton que le transporteur vérifie (RFC 8292) */
function signature(endpoint: string) {
  const { pub, priv } = siteKeys();
  const part = (o: object) => b64(Buffer.from(JSON.stringify(o)));
  const claims = { aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: "https://www.layalistories.com" };
  const head = `${part({ typ: "JWT", alg: "ES256" })}.${part(claims)}`;
  return `vapid t=${head}.${b64(sign("sha256", Buffer.from(head), { key: priv, dsaEncoding: "ieee-p1363" }))}, k=${pub}`;
}

/** `fixed` : seulement pour vérifier le calcul avec l'exemple officiel de la norme */
export function encrypt(to: Pick<Device, "p256dh" | "auth">, text: string, fixed?: { key: Buffer; salt: Buffer }) {
  const theirs = Buffer.from(to.p256dh, "base64url");
  const once = createECDH("prime256v1");
  if (fixed) once.setPrivateKey(fixed.key);
  else once.generateKeys();
  const ours = once.getPublicKey();
  const salt = fixed?.salt ?? randomBytes(16);
  const shared = hmac(Buffer.from(to.auth, "base64url"), once.computeSecret(theirs));
  const prk = hmac(salt, hmac(shared, Buffer.concat([Buffer.from("WebPush: info\0"), theirs, ours, Buffer.from([1])])));
  const key = hmac(prk, Buffer.from("Content-Encoding: aes128gcm\0\x01")).subarray(0, 16);
  const nonce = hmac(prk, Buffer.from("Content-Encoding: nonce\0\x01")).subarray(0, 12);
  const gcm = createCipheriv("aes-128-gcm", key, nonce);
  const body = Buffer.concat([gcm.update(Buffer.from(text)), gcm.update(Buffer.from([2])), gcm.final(), gcm.getAuthTag()]);
  const size = Buffer.alloc(4);
  size.writeUInt32BE(4096);
  return Buffer.concat([salt, size, Buffer.from([ours.length]), ours, body]);
}

/**
 * sent : le transporteur l'a prise, il la garde 3 jours si le téléphone est éteint ·
 * gone : ce téléphone n'en veut plus (appli effacée, alertes coupées) · failed : pas partie, même au deuxième essai
 */
export async function push(to: Device, text: string): Promise<"sent" | "gone" | "failed"> {
  let why = "";
  for (let tries = 0; tries < 2; tries++) {
    if (tries) await new Promise((r) => setTimeout(r, 1500));
    try {
      const res = await fetch(to.endpoint, {
        method: "POST",
        headers: { Authorization: signature(to.endpoint), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "259200", Urgency: "high" },
        body: new Uint8Array(encrypt(to, text)),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) return "sent";
      if (res.status === 404 || res.status === 410) return "gone";
      why = `${res.status} ${(await res.text()).slice(0, 200)}`;
      if (res.status !== 429 && res.status < 500) break;
    } catch (e) {
      why = String(e);
    }
  }
  console.error("[alertes] pas partie :", new URL(to.endpoint).hostname, why);
  return "failed";
}
