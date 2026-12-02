import { getWooConfig } from "@/lib/config";
import type { WCImage } from "./types";
import { wpFetch } from "@/lib/wp-fetch";
import { sizeGuideHtml } from "@/lib/size-guide";

// Campos ACF del grupo "Single product" (group_691a068053282) en Productos:
// imagen_hover, shoot_1..shoot_4, desplegable_1/2 (+ _title). WooCommerce los expone
// en meta_data con el valor en crudo (el id del adjunto para los campos de imagen),
// así que hay que resolverlos aparte contra wp/v2/media.

export interface WCProductAcf {
  hoverImage: WCImage | null;
  gallery: WCImage[];
  /** shoot_1..shoot_4 en su posición (null si el campo está vacío): cada campo tiene su hueco fijo en la ficha. */
  shoots: (WCImage | null)[];
  careTitle: string;
  careHtml: string;
  sizeGuideTitle: string;
  sizeGuideHtml: string;
}

const EMPTY_ACF: WCProductAcf = {
  hoverImage: null,
  gallery: [],
  shoots: [null, null, null, null],
  careTitle: "Fabric and care",
  careHtml: "",
  sizeGuideTitle: "Size guide",
  sizeGuideHtml: "",
};

interface RawMeta {
  key: string;
  value: unknown;
}
/** Foto de ACF que WordPress añade ya resuelta al producto (mu-plugins/tatsmood-content.php). */
interface RawProductMedia {
  id: number;
  url: string;
  width: number;
  height: number;
  alt: string;
  focal?: [number, number];
  srcset?: string;
}
interface RawProduct {
  id: number;
  meta_data?: RawMeta[];
  tatsmood_media?: RawProductMedia[];
}

function metaMap(raw: RawProduct): Record<string, string> {
  const map: Record<string, string> = {};
  for (const m of raw.meta_data ?? []) {
    if (typeof m.value === "string") map[m.key] = m.value;
  }
  return map;
}

type RawMedia = {
  id: number;
  source_url: string;
  alt_text: string;
  title?: { rendered?: string };
  media_details?: { width?: number; height?: number };
  tatsmood_focal?: [number, number];
  tatsmood_srcset?: string;
};

/** Una petición a /wp/v2/media (como mucho 100 fotos, el máximo que da WordPress de una vez). */
async function fetchMediaChunk(url: string, ids: number[]): Promise<RawMedia[]> {
  const res = await wpFetch(
    `${url}/wp-json/wp/v2/media?include=${ids.join(",")}&per_page=100&_fields=id,source_url,alt_text,title,media_details,tatsmood_focal,tatsmood_srcset`,
    { cache: "no-store" },
  );
  // Si WordPress falla (p. ej. el MySQL compartido rechaza la conexión), error y no un
  // resultado vacío: un vacío se guardaba en la caché y las tarjetas se quedaban sin la foto
  // de hover (y la ficha sin galería) durante horas. Con el error, la página se reintenta
  // (en el build) o se sigue sirviendo la versión anterior, que sí estaba completa.
  if (!res.ok) throw new Error(`WordPress /wp/v2/media: ${res.status}`);
  return (await res.json()) as RawMedia[];
}

export async function fetchMediaMap(ids: number[]): Promise<Record<number, WCImage>> {
  const unique = Array.from(new Set(ids.filter((id) => Number.isInteger(id) && id > 0)));
  if (unique.length === 0) return {};
  const { url } = getWooConfig();
  // De 100 en 100: la tienda entera pide más (45 productos × foto de hover + 4 shoots) y,
  // en una sola petición, WordPress solo devolvía las 100 primeras.
  const chunks: number[][] = [];
  for (let i = 0; i < unique.length; i += 100) chunks.push(unique.slice(i, i + 100));
  const media = (await Promise.all(chunks.map((c) => fetchMediaChunk(url, c)))).flat();
  const map: Record<number, WCImage> = {};
  for (const m of media) {
    map[m.id] = {
      id: m.id,
      src: m.source_url,
      name: m.title?.rendered ?? "",
      alt: m.alt_text ?? "",
      width: m.media_details?.width,
      height: m.media_details?.height,
      focal: m.tatsmood_focal,
      srcset: m.tatsmood_srcset || undefined,
    };
  }
  return map;
}

export async function resolveAcfForProducts(raws: RawProduct[]): Promise<Record<number, WCProductAcf>> {
  const metas = raws.map((r) => ({ id: r.id, meta: metaMap(r) }));
  const allIds: number[] = [];
  for (const { meta } of metas) {
    for (const key of ["imagen_hover", "shoot_1", "shoot_2", "shoot_3", "shoot_4"]) {
      const v = Number(meta[key]);
      if (v) allIds.push(v);
    }
  }
  const mediaMap = await fetchMediaMap(allIds);
  // Las fotos que /wp/v2/media no da (las subidas a un producto en borrador: vista previa)
  // se cogen de las que WordPress manda junto al producto.
  for (const raw of raws) {
    for (const m of raw.tatsmood_media ?? []) {
      mediaMap[m.id] ??= { id: m.id, src: m.url, name: "", alt: m.alt ?? "", width: m.width, height: m.height, focal: m.focal, srcset: m.srcset || undefined };
    }
  }

  const out: Record<number, WCProductAcf> = {};
  for (const { id, meta } of metas) {
    const hoverId = Number(meta.imagen_hover);
    const gallery = (["shoot_1", "shoot_2", "shoot_3", "shoot_4"] as const)
      .map((k) => Number(meta[k]))
      .filter((v) => v > 0)
      .map((v) => mediaMap[v])
      .filter((v): v is WCImage => !!v);

    const shoots = (["shoot_1", "shoot_2", "shoot_3", "shoot_4"] as const).map((k) => {
      const v = Number(meta[k]);
      return v > 0 ? (mediaMap[v] ?? null) : null;
    });

    out[id] = {
      shoots,
      hoverImage: hoverId ? (mediaMap[hoverId] ?? null) : null,
      gallery,
      careTitle: meta.desplegable_1_title || EMPTY_ACF.careTitle,
      careHtml: meta.desplegable_1 || "",
      sizeGuideTitle: meta.desplegable_2_title || EMPTY_ACF.sizeGuideTitle,
      sizeGuideHtml: sizeGuideHtml(meta.desplegable_2, meta.tatsmood_size_table),
    };
  }
  return out;
}

/** Añade ancho y alto originales a las fotos de la galería (WooCommerce no los da). */
export async function withImageSizes(images: WCImage[]): Promise<WCImage[]> {
  const media = await fetchMediaMap(images.map((img) => img.id)).catch(() => ({}) as Record<number, WCImage>);
  return images.map((img) => {
    const m = media[img.id];
    return m?.width && m?.height ? { ...img, width: m.width, height: m.height, focal: m.focal ?? img.focal, srcset: m.srcset ?? img.srcset } : img;
  });
}

