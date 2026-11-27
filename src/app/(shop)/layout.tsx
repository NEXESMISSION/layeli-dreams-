import { getSettings, toPublicSettings } from "@/lib/settings";
import { getI18n } from "@/i18n/server";
import { ShopProvider } from "@/components/shop/ShopProvider";
import { Header } from "@/components/shop/Header";
import { Footer } from "@/components/shop/Footer";
import { CartDrawer } from "@/components/shop/CartDrawer";
import { ContactFab } from "@/components/shop/ContactFab";

export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [settings, { lang, messages }] = await Promise.all([getSettings(), getI18n()]);
  const pub = toPublicSettings(settings);
  return (
    <ShopProvider settings={pub} lang={lang} messages={messages}>
      <Header />
      <main>{children}</main>
      <Footer settings={pub} />
      <CartDrawer />
      <ContactFab />
    </ShopProvider>
  );
}
