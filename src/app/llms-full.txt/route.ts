import { buildLlmsTxt, textResponse } from "@/lib/llms";

export const dynamic = "force-dynamic";

/** Version complète : chaque histoire en détail + FAQ en français et en arabe */
export async function GET() {
  return textResponse(await buildLlmsTxt(true));
}
