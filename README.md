# MadeWhereFamous

Famous foods, made where they're famous. Atreyapuram Pootharekulu, Tapeswaram Kaja and more, bought from the original shops and delivered.

Full product plan: [PLAN.md](PLAN.md). This repo is **Phase 1**: customer side + Razorpay payments + a simple admin.

Stack: Next.js 16 · Supabase · Razorpay · OpenStreetMap (Leaflet) · Tailwind · Vercel. All free tiers.

## What's in Phase 1

- **Home**: search, carousel of famous foods, product list with Zomato-style ADD → − 1 + counter, sticky "View cart" bar
- **Shops**: filter by "Atreyapuram Pootharekulu" etc., big shop cards, shop page with its own menu
- **Cart**: mandatory current-location pin (drag to move), flat/landmark/phone, bill with delivery fee (free above a limit), Razorpay checkout (UPI QR, apps, cards). No cash on delivery.
- **My Orders**: order list + tracking timeline
- **Login**: email login link (free, no setup). Google login can be switched on with `NEXT_PUBLIC_GOOGLE_LOGIN=on` once a Google OAuth client is added in Supabase. Phone OTP later.
- **Hamburger menu**: My Orders, About, Contact, List your shop
- **/admin**: orders (status, assign shop, place), famous foods (customer price, photo, carousel), shops + shop prices with your margin, delivery settings

Without Supabase keys the site runs in **preview mode** with sample data, so you can see the design right away.

## Setup (one time)

1. **Supabase** (supabase.com, free): New project → SQL Editor → paste all of `supabase/schema.sql` → Run.
2. **Google login**: Supabase → Authentication → Sign In / Providers → Google → enable (needs a Google OAuth client from console.cloud.google.com; redirect URL is shown on that Supabase screen). Then Authentication → URL Configuration → Site URL = your Vercel URL, and add `http://localhost:3000/**` and `https://your-domain/**` to Redirect URLs.
3. **Razorpay** (razorpay.com): Settings → API Keys → generate **Test** keys first.
4. Copy `.env.example` to `.env.local` and fill the values. Put the same values in Vercel → Project → Settings → Environment Variables, then redeploy.
5. Log in on the site once, then in Supabase SQL Editor run:
   `update public.profiles set role = 'admin' where email = 'YOUR_EMAIL';`
   Now the menu shows **Admin**.
6. Razorpay → Webhooks → add `https://your-domain/api/razorpay/webhook`, events `payment.captured` and `order.paid`, and put the secret in `RAZORPAY_WEBHOOK_SECRET`.

## Run locally

```bash
npm install
npm run dev
```

## Automated delivery (Shiprocket)

1. Sign up at shiprocket.in and finish KYC (Laxis Solutions documents).
2. Settings → API → Configure → create an **API user** (a separate email). Put its email/password in Vercel as `SHIPROCKET_EMAIL` / `SHIPROCKET_PASSWORD`.
3. Settings → API → Webhooks → URL `https://your-domain/api/courier/updates`, pick any secret token, and put it in Vercel as `SHIPROCKET_WEBHOOK_TOKEN`.
4. In Admin → Shops, fill each shop's pickup address, pincode and phone. The site registers it in Shiprocket the first time it ships (Shiprocket may text the shop a one-time code to verify the phone).
5. Redeploy. From then on, every paid order books a courier automatically; tracking updates appear on the order page.

## Automatic shop payouts (Razorpay Route)

1. Ask Razorpay to enable **Route** on your account (needs live activation).
2. Razorpay → Route → Linked Accounts → add each shop (their bank + KYC). Copy the `acc_…` id.
3. Paste it into Admin → Shops → "Razorpay Route linked account". Each payment then sends the shop its price automatically; you keep the margin.
4. Add `transfer.processed` and `transfer.failed` to your Razorpay webhook events.

## Next phases (see PLAN.md)

2. Shop owner sign-up + dashboard · 3. Admin reports · 4. WhatsApp notifications, custom domain
