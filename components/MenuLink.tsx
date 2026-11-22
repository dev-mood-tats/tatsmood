import Link from "next/link";
import { noTranslate } from "@/lib/navigation";
import type { MenuItem } from "@/lib/wordpress/content";

/** Elemento de un menú de WordPress: enlace interno de Next.js o externo en otra pestaña. */
export function MenuLink({ item, className, onClick }: { item: MenuItem; className?: string; onClick?: () => void }) {
  const translate = noTranslate(item.label) ? "no" : undefined;
  // Primera letra siempre en mayúscula: la traducción automática dejaba algunos en minúscula
  // («T-shirts» → «camisetas»). En inglés no cambia nada (ya empiezan en mayúscula).
  // inline-block: ::first-letter solo funciona en elementos de bloque.
  className = `inline-block first-letter:uppercase ${className ?? ""}`;
  return item.external ? (
    <a href={item.href} target="_blank" rel="noreferrer" className={className} onClick={onClick} translate={translate}>
      {item.label}
    </a>
  ) : (
    <Link href={item.href} className={className} onClick={onClick} translate={translate}>
      {item.label}
    </Link>
  );
}
