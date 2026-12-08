import { Suspense } from "react";
import type { Metadata } from "next";
import { Inter_Tight } from "next/font/google";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { RevealImages } from "@/components/RevealImages";
import { CookieBanner } from "@/components/CookieBanner";
import { PressFeedback } from "@/components/PressFeedback";
import { ConsentScripts } from "@/components/ConsentScripts";
import { MetaPageViews } from "@/components/MetaPixel";
import { SITE_NAME, siteUrl } from "@/lib/seo";
import "./globals.css";
import "./wp-content.css";
import "./home.css";
import "./reveal.css";

// Tipografía de marca (idéntica a la web original en WordPress/Elementor): Inter Tight.
const interTight = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-inter-tight",
  weight: ["300", "400", "500", "600"],
});

// SEO por defecto; cada página añade lo suyo (lib/seo.ts). Títulos «Página – tatsmood».
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: SITE_NAME,
    template: `%s – ${SITE_NAME}`,
  },
  description: "Graphic design brand founded and based in Valencia, Spain: merchandising based on wellness, nature and life lessons.",
  applicationName: SITE_NAME,
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
  // Verificación del dominio en Meta (portfolio tatsmood → Seguridad de la marca → Dominios).
  other: { "facebook-domain-verification": "v6xaz43n4ujgxt6p01vddqt04mnkyb" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`h-full antialiased ${interTight.variable}`}>
      <body className="relative min-h-full flex flex-col font-sans">
        <Header />
        {/* Sin relleno arriba: la cabecera es «sticky» y ya ocupa su sitio en la página. */}
        <main className="flex-1">{children}</main>
        {/* El pie lee los menús de WordPress: dentro de <Suspense> para que, si su caché acaba
            de caducar (p. ej. tras guardar en WordPress), no bloquee el prerenderizado. */}
        <Suspense fallback={<footer className="site-footer mt-[100px] h-16 lg:mt-[clamp(60px,10svh,150px)]" />}>
          <Footer />
        </Suspense>
        <RevealImages />
        <CookieBanner />
        <ConsentScripts />
        {/* PageView del píxel de Meta al navegar (usa la ruta: dentro de <Suspense>). */}
        <Suspense fallback={null}>
          <MetaPageViews />
        </Suspense>
        <PressFeedback />
      </body>
    </html>
  );
}
