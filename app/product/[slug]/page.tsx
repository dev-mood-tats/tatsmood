import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductPageSkeleton } from "@/components/ProductPageSkeleton";
import { getAllProductSlugs, getProductBySlug, getProductVariations } from "@/lib/woocommerce/catalog";
import { pageMetadata } from "@/lib/seo";
import { ProductView, productDescription } from "./ProductView";

export async function generateMetadata({ params }: PageProps<"/product/[slug]">) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return {};
  return pageMetadata({
    title: product.name,
    description: productDescription(product),
    path: `/product/${product.slug}`,
    image: product.images[0],
  });
}

// Todas las fichas se generan al hacer el build, así se sirven ya montadas y los enlaces
// de las tarjetas las precargan al aparecer en pantalla. Un producto nuevo creado después
// se genera en su primera visita y queda guardado.
export async function generateStaticParams() {
  const slugs = await getAllProductSlugs();
  return slugs.map((slug) => ({ slug }));
}

async function ProductContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  const variations = product.type === "variable" ? await getProductVariations(product.id) : [];
  return <ProductView product={product} variations={variations} />;
}

export default function ProductPage({ params }: PageProps<"/product/[slug]">) {
  return (
    <>
      {/* Marca la página como ficha: en móvil la cabecera va siempre en blanco (globals.css). */}
      <div data-solid-header hidden />
      <Suspense
        fallback={<ProductPageSkeleton />}
      >
        <ProductContent params={params} />
      </Suspense>
    </>
  );
}
