import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/seo";

// robots.txt: todo indexable salvo el checkout, las páginas de pedido, la API y las vistas previas.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/checkout", "/order/", "/api/", "/preview/"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
