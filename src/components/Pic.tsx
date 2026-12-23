import { preload } from "react-dom";
import { picture, preview } from "@/lib/images";

type Props = Omit<React.ComponentProps<"img">, "src" | "srcSet" | "sizes" | "fetchPriority"> & {
  /** l'adresse de l'image, sans la taille : /accueil/photo.webp */
  url: string;
  /** la largeur affichée */
  sizes: string;
  /** la première image qu'on voit en arrivant : demandée avant tout le reste */
  priority?: boolean;
};

/** Une image du site, dans la taille et le format les plus légers pour cet écran (src/lib/images.ts) */
export function Pic({ url, sizes, priority, alt, style, ...img }: Props) {
  const p = picture(url, sizes), blur = preview(url);
  if (priority && p.avif) preload(p.src, { as: "image", type: "image/avif", imageSrcSet: p.avif, imageSizes: p.sizes, fetchPriority: "high" });
  // eslint-disable-next-line @next/next/no-img-element
  const el = <img {...img} style={blur ? { background: `url(data:image/webp;base64,${blur}) 50% / cover`, ...style } : style} alt={alt} fetchPriority={priority ? "high" : undefined} sizes={p.avif ? undefined : p.sizes} srcSet={p.srcSet} src={p.src} />;
  if (!p.avif) return el;
  return (
    // contents : pour la mise en page, l'image est directement à sa place
    <picture className="contents">
      <source type="image/avif" srcSet={p.avif} sizes={p.sizes} />
      {el}
    </picture>
  );
}
