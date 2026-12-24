"use client";

import { useChildName } from "@/lib/child-name";
import { BookCover } from "./BookCover";

/** La couverture sur la page de l'histoire : elle porte le prénom de l'enfant dès qu'il est écrit */
export function LiveCover(props: React.ComponentProps<typeof BookCover>) {
  const child = useChildName().trim();
  return <BookCover {...props} name={child && props.gender ? child : props.name} />;
}
