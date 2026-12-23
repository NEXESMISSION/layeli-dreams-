# Layeli Dreams

Personalized story books for kids and couples. The customer picks a story, uploads a photo, adds the names, and orders. **There is no online payment**: they fill in a short form, your team calls them to confirm, and they pay cash on delivery.

- **Shop** (French + Arabic right-to-left, mobile-first; switch with the FR / عربي button):
  - **Step-by-step book creator:** one question per screen (name and boy/girl → photo → short message → review). When something is missing, the page points to the exact spot with a plain message.
  - **Several children in one order:** after each book, "Same story for another child", "Choose another story" or "Finish my order". The cart shows "Book 1 · for Adam", "Book 2 · for Lina", each with Edit / Remove.
  - **"✨ Sur mesure" (custom story) button** in the menu, home and catalog. It opens `/sur-mesure`, which explains how it works. The customer picks who it's for (love story, partner, family, child, friend, other), leaves a first name and phone number, and taps **"Continue on WhatsApp"** (opens WhatsApp with a ready message) or **"Call me back"**. No long text to write: the story is built together on WhatsApp or by phone. Requests land in **Admin → Sur mesure**. The "À partir de" price, cover and texts are in Admin → Histoires → "Votre histoire sur mesure"; set it to hidden to remove the button.
  - **20 stories, all readable**: "📖 Lire l'histoire" opens a book reader (8 pages, illustration + text, swipe to turn pages). The customer types their child's name (or the couple's names) and picks boy/girl, and the whole story updates live. At the end, "Créer ce livre pour …" opens the book creator already filled in. Story texts (French + Arabic) are in `src/content/stories/`.
  - Checkout form (no online payment), thank-you page, delivery & order tracking, contact page, floating WhatsApp/call button.
- **Admin** (`/admin`, always in French): secure login, dashboard, orders (status, customer photos, call/WhatsApp buttons, notes, assignment, courier, plus the customer's language so you call them in Arabic or French), stories (add/edit/hide, cover upload, Arabic version), contact messages, team (several accounts, roles), settings, my account.
- **Phone alerts**: open `/admin` on a phone and tap **Activer les alertes** (on iPhone, add the page to the home screen first). Every order, custom story request and message then rings there within seconds, and tapping the alert opens it. No extra account: `src/lib/alerts.ts` (who gets it), `src/lib/web-push.ts` (encryption and sending), `public/admin-sw.js` (the phone side). The keys come from `AUTH_SECRET`; if it ever changes, each phone signs up again the next time the admin is opened on it.

Brand identity, logo files and the ChatGPT prompts for the covers: see [BRAND.md](BRAND.md).

## Run it locally

```powershell
npm install
npm run setup   # creates the tables on Supabase, locks them down, creates storage buckets, stories and the first admin
npm run dev
```

Shop: http://localhost:3000. Admin: http://localhost:3000/admin. The first admin's email and password are `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `.env`; change the password in **Mon compte** after your first login.

## Where things live

| What | Where |
|---|---|
| Secrets (Supabase, DB password, session key) | `.env` (git-ignored). Template: `.env.example` |
| Database | Supabase Postgres, private schema `app` (not exposed to the Supabase public API, RLS on) |
| Customer photos | Supabase Storage bucket `customer-photos` (**private**, viewed only through the admin) |
| Story covers | Supabase Storage bucket `covers` (public) |
| Stories, prices, contact numbers, delivery fees | Admin → Histoires / Paramètres |
| All site texts, French + Arabic (buttons, steps, errors, FAQ) | `src/i18n/dict.ts` — each line is `["français", "عربي"]` |
| Arabic title/description of each story | Admin → Histoires → edit → "Version arabe" |
| Courier integration | `src/lib/courier.ts` + Admin → Paramètres → Connexion API du livreur |

## Delivery company (Best Delivery or another)

- **Manual mode (default):** create the parcel on the courier's website, then paste the tracking number into the order. The order switches to "Expédiée" and the customer sees it on the tracking page.
- **API mode:** once the courier gives you their API URL and key, enter them in Admin → Paramètres. A **"Envoyer au livreur"** button then creates the parcel automatically. If their field names differ, adapt `buildCourierPayload()` in `src/lib/courier.ts`.

## Security in place

Passwords hashed with bcrypt; signed httpOnly session cookies that are revoked on password change or deactivation. Every admin page and action is checked on the server. Login attempts are rate-limited. Uploads are checked by their real file type. The public Supabase key cannot read orders, accounts or customer photos.

## Before going live

1. Change the Supabase DB password, the secret key and `AUTH_SECRET`, then update `.env` on the server.
2. In Admin → Paramètres, fill in WhatsApp, phone, Instagram/Facebook and the delivery fees.
3. Host the app close to the database (EU, ideally Frankfurt) for fast pages. On Vercel, use the port-6543 pooler URL; see `.env.example`.
