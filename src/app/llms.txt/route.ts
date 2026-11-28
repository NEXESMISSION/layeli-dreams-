import { buildLlmsTxt, textResponse } from "@/lib/llms";

export const dynamic = "force-dynamic";

/** Résumé du site pour les assistants IA (format llms.txt) */
export async function GET() {
  return textResponse(await buildLlmsTxt(false));
}
