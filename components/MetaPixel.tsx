"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { trackMeta } from "@/lib/meta-pixel";

/**
 * PageView en cada cambio de página. La primera visita ya la cuenta el propio script del
 * píxel al cargarse (components/ConsentScripts.tsx); aquí solo las navegaciones dentro de la
 * web, que no recargan la página. Va dentro de <Suspense> en el layout (usa la ruta).
 */
export function MetaPageViews() {
  const pathname = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    trackMeta("PageView");
  }, [pathname]);
  return null;
}

/**
 * ViewContent al abrir una ficha de producto. Un producto con tallas se manda como
 * «product_group» con el id del grupo (el mismo que usa el catálogo de Meta).
 */
export function MetaViewContent({
  contentId,
  variable,
  name,
  price,
}: {
  contentId?: string;
  variable: boolean;
  name: string;
  price: number;
}) {
  useEffect(() => {
    if (!contentId) return;
    trackMeta("ViewContent", {
      content_ids: [contentId],
      content_type: variable ? "product_group" : "product",
      content_name: name,
      value: price,
      currency: "EUR",
    });
  }, [contentId, variable, name, price]);
  return null;
}
