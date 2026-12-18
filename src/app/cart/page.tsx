import { getSettings } from "@/lib/data";
import { getUser, isSupabaseConfigured } from "@/lib/supabase/server";
import { CartView } from "./cart-view";

export const metadata = { title: "Cart — MadeWhereFamous" };

export default async function CartPage() {
  const [settings, user] = await Promise.all([getSettings(), getUser()]);
  const paymentsReady = isSupabaseConfigured && Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
  return <CartView settings={settings} loggedIn={Boolean(user)} paymentsReady={paymentsReady} />;
}
