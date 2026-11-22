import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentCart } from "@/lib/cart-session";
import { getMenusSafe } from "@/lib/wordpress/content";
import { CartDrawer } from "./CartDrawer";
import { Logo } from "./Logo";
import { HeaderShell } from "./HeaderShell";
import { MobileMenu, NavMenu } from "./NavMenu";

/** Lee el carrito (cookie + Store API) y los menús de WordPress, por eso va dentro de <Suspense>. */
async function HeaderNav() {
  await connection();
  const [cart, menus] = await Promise.all([
    getCurrentCart().catch((e) => {
      console.error("[carrito] No se pudo cargar:", e);
      return null;
    }),
    getMenusSafe(),
  ]);
  return (
    <nav className="flex items-center gap-[15px] lg:gap-6">
      <NavMenu menus={menus} />
      <CartDrawer cart={cart} />
      <MobileMenu menus={menus} />
    </nav>
  );
}

export function Header() {
  return (
    <HeaderShell>
      <div className="flex h-[55px] items-center lg:h-16 justify-between px-5 lg:px-[15px]">
        <Link href="/" className="shrink-0" translate="no">
          {/* Logo de la web real, a 60px de ancho en móvil y 80px en escritorio, del color del
              texto de la cabecera (components/Logo.tsx): blanco con el modo de fusión
              «exclusion» (negro sobre blanco e invertido sobre fotos) y negro cuando la
              cabecera es blanca (al hacer scroll en móvil y en las fichas en móvil). */}
          <Logo className="block h-auto w-[60px] lg:w-20" />
        </Link>
        <Suspense
          fallback={
            <nav className="flex items-center gap-[15px] lg:gap-6">
              <span className="hidden lg:inline">Search</span>
              <span className="hidden lg:inline">Menu</span>
              <span>
                <span className="hidden lg:mr-[0.25em] lg:inline">Cart</span>
                <span translate="no">(·)</span>
              </span>
            </nav>
          }
        >
          <HeaderNav />
        </Suspense>
      </div>
    </HeaderShell>
  );
}
