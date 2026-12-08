"use client";

import { getConsent } from "@/lib/consent";
import { META_PIXEL_ID } from "@/lib/cookies";

/**
 * Eventos del píxel de Meta («Datos de Tatsmood») en la web.
 *
 * El píxel solo se carga con permiso de cookies de publicidad (components/ConsentScripts.tsx);
 * sin permiso, estas funciones no hacen nada. Los ids de producto («content_ids») son los
 * mismos que usa el catálogo de Meta: los calcula WordPress con el plugin Meta for
 * WooCommerce y llegan en «meta_content_id».
 *
 * Reparto con el plugin de WooCommerce (shop.tatsmood.com):
 * - Web (aquí): PageView, ViewContent y AddToCart.
 * - Checkout de WordPress (plugin): InitiateCheckout y Purchase, con la API de conversiones.
 */

type PixelEvent = "PageView" | "ViewContent" | "AddToCart";

export type ProductEventParams = {
  content_ids: string[];
  /** «product_group» para un producto con variaciones (tallas) visto en su ficha. */
  content_type: "product" | "product_group";
  content_name: string;
  value: number;
  currency: "EUR";
  contents?: { id: string; quantity: number }[];
};

type Fbq = (command: "track", event: PixelEvent, params?: ProductEventParams) => void;
declare global {
  interface Window {
    fbq?: Fbq;
  }
}

const pending: [PixelEvent, ProductEventParams | undefined][] = [];
let waiting: ReturnType<typeof setInterval> | null = null;

/**
 * Manda un evento al píxel. Si el script aún está cargando (pasa al entrar directamente en
 * una ficha), se guarda y se manda en cuanto esté listo, como mucho 10 s después.
 */
export function trackMeta(event: PixelEvent, params?: ProductEventParams) {
  if (typeof window === "undefined" || !META_PIXEL_ID || !getConsent()?.targeting) return;
  if (typeof window.fbq === "function") {
    window.fbq("track", event, params);
    return;
  }
  pending.push([event, params]);
  if (waiting) return;
  const started = Date.now();
  waiting = setInterval(() => {
    if (typeof window.fbq === "function") {
      for (const [e, p] of pending.splice(0)) window.fbq("track", e, p);
    }
    if (typeof window.fbq === "function" || Date.now() - started > 10_000) {
      pending.length = 0;
      if (waiting) clearInterval(waiting);
      waiting = null;
    }
  }, 200);
}
