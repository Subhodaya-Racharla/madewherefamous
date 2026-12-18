import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/fraunces";
import "./globals.css";
import { CartProvider } from "@/components/cart-provider";
import { AppHeader } from "@/components/app-header";
import { BottomNav } from "@/components/bottom-nav";
import { getProfile } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "MadeWhereFamous — Famous foods, made where they're famous",
  description:
    "Atreyapuram Pootharekulu, Tapeswaram Kaja and more — bought from the original shops in their home towns and delivered to you.",
};

export const viewport: Viewport = { themeColor: "#fbf6ee", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const profile = await getProfile().catch(() => null);
  const me = profile ? { name: profile.full_name, email: profile.email, isAdmin: profile.role === "admin" } : null;

  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <CartProvider>
          <AppHeader me={me} />
          <main className="mx-auto max-w-2xl pb-40">{children}</main>
          <BottomNav />
        </CartProvider>
      </body>
    </html>
  );
}
