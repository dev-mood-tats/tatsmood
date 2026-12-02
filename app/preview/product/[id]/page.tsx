import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ProductPageSkeleton } from "@/components/ProductPageSkeleton";
import { isValidPreviewToken } from "@/lib/preview";
import { getProductForPreview, getProductVariationsForPreview } from "@/lib/woocommerce/catalog";
import { ProductView } from "../../../product/[slug]/ProductView";

/**
 * Vista previa de un producto (también en borrador) con el diseño real de la web. Se llega
 * desde el botón «Vista previa» del producto en WordPress, con un enlace firmado que caduca
 * (lib/preview.ts). Siempre al momento, sin caché, y fuera de Google.
 */
export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function PreviewContent({ params, searchParams }: Props) {
  await connection();
  const { id: rawId } = await params;
  const query = await searchParams;
  const expires = typeof query.expires === "string" ? query.expires : undefined;
  const token = typeof query.token === "string" ? query.token : undefined;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0 || !isValidPreviewToken(id, expires, token)) notFound();

  const product = await getProductForPreview(id);
  if (!product) notFound();
  const variations = product.type === "variable" ? await getProductVariationsForPreview(product.id) : [];
  return <ProductView product={product} variations={variations} preview />;
}

export default function ProductPreviewPage(props: Props) {
  return (
    <>
      {/* Como en la ficha: en móvil, cabecera siempre en blanco (globals.css). */}
      <div data-solid-header hidden />
      <Suspense fallback={<ProductPageSkeleton />}>
        <PreviewContent {...props} />
      </Suspense>
    </>
  );
}
