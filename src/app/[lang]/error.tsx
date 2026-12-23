"use client";

import { Lili, LogoFull } from "@/components/icons";

/** Une panne : la page de la marque, dans les deux langues, jamais l'écran noir en anglais */
export default function ErrorPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <LogoFull className="w-36" />
      <Lili pose="sleep" className="mt-6 size-40" />
      <h1 className="mt-4 text-2xl font-semibold">La page ne répond pas</h1>
      <p lang="ar" dir="rtl" className="mt-1 text-xl font-bold">الصفحة لا تستجيب</p>
      <button type="button" onClick={() => window.location.reload()} className="btn-primary mt-6">Réessayer · أعيدوا المحاولة</button>
    </main>
  );
}
