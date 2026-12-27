/** Le numéro du navigateur et de la visite, au hasard, dans un seul cookie : « <navigateur>.<visite> ». Rien sur la personne. */
export const VISIT_COOKIE = "ld_vs";
const ID = /^[a-z0-9]{12,24}$/;
export function readVisitCookie(value?: string): { visitor: string; visit: string } | null {
  const [visitor, visit] = (value ?? "").split(".");
  return ID.test(visitor ?? "") && ID.test(visit ?? "") ? { visitor, visit } : null;
}
