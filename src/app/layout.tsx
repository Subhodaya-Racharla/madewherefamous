import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/fraunces";
import "./globals.css";
import { CartProvider } from "@/components/cart-provider";
import { AppHeader } from "@/components/app-header";
import { BottomNav } from "@/components/bottom-nav";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: "MadeWhereFamous — Famous foods, made where they're famous",
  description:
    "Atreyapuram Pootharekulu, Tapeswaram Kaja and more — bought from the original shops in their home towns and delivered to you.",
};

export const viewport: Viewport = { themeColor: "#fbf6ee", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: LayoutProps<"/">) {

  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <CartProvider>
          <AppHeader />
          <main className="mx-auto max-w-2xl pb-40">
            {children}
            <SiteFooter />
          </main>
          <BottomNav />
        </CartProvider>
      </body>
    </html>
  );
}
