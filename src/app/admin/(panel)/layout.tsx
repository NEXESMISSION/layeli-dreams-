import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { AdminNav } from "@/components/admin/AdminNav";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin Layeli" }, robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [newOrders, unread, newCustom] = await Promise.all([
    db.order.count({ where: { status: "new" } }),
    db.message.count({ where: { read: false } }),
    db.customRequest.count({ where: { status: "new" } }),
  ]);

  return (
    // l'admin reste en français, de gauche à droite, même si le site est affiché en arabe
    <div dir="ltr" lang="fr" className="min-h-dvh bg-[#f6f5fa] font-sans">

      <AdminNav name={user.name} role={user.role} newOrders={newOrders} unread={unread} newCustom={newCustom} />
      <div className="pb-24 lg:pb-10 lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:py-8">{children}</div>
      </div>
    </div>
  );
}
