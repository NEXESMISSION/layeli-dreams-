import { BrandIcon } from "@/components/icons";

/** Le message d'erreur sous un champ */
export function ErrorText({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="mt-2 flex items-start gap-1.5 rounded-xl bg-coral-50 px-3 py-2 text-[14px] font-bold text-coral-700">
      <BrandIcon name="point" className="size-6" />
      <span>{children}</span>
    </p>
  );
}
