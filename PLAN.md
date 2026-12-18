# MadeWhereFamous — Project Plan

> Read this whole file before writing any code. Build one phase at a time. Do not start the next phase until the current one is tested and approved.

## 1. What this is

**MadeWhereFamous** (madewherefamous.com) is a website that sells famous local foods of Andhra Pradesh, bought from the actual shops in the town each food is famous for — e.g. **Atreyapuram Pootharekulu**, **Tapeswaram Kaja**. The promise is authenticity: never copies made elsewhere.

- Shops in each town register (free) and get orders through the site.
- The customer pays once. **Razorpay Route** splits the payment automatically: the shop's price goes straight to the shop's bank, the margin stays with the owner.
- **Delivery is fully automated with Shiprocket**: the courier picks up from the shop and delivers to the customer's door, anywhere in India. No own riders, no bus route.
- Customers order as guests (no login): details and location are asked only at checkout.

## 2. Tech stack

- **Next.js** (App Router, TypeScript) on **Vercel**
- **Supabase**: Postgres, Auth (phone OTP), Storage (images only, no video), Row Level Security
- **Razorpay**: online payments only (UPI incl. dynamic QR, cards). **No cash on delivery.**
- **Shiprocket** for courier booking, pickup and live tracking
- **WhatsApp** notifications later (shops and customers)
- Google Maps for location pin and navigation links
- Tailwind CSS

## 3. Design rules

- It is a **website, not an app** — but it must **look and feel like Zomato / Swiggy**.
- **Mobile-first.** Bottom tab bar on phones. Must also work on desktop.
- Every product shows its town: "Atreyapuram Pootharekulu", "Tapeswaram Kaja".
- Images only (no video uploads) for shops and products.
- Shop owner pages must support **Telugu and English**, with big, simple buttons.

## 4. User roles

| Role | Logs in with | Sees |
|---|---|---|
| Customer | No login (guest checkout) | Customer site |
| Shop owner | Email/phone code (Phase 2) | Shop dashboard |
| Admin (owner) | Email login, admin flag, hidden at /admin | Admin panel |

One phone number = one account with one role. Roles are enforced with Supabase RLS.

## 5. Customer side

**Header (every page):** location at top left ("Delivering to …" + address), profile icon at top right.
**Bottom tabs:** Home · Shops · Cart.
**Hamburger menu:** About, Contact, List your shop, My Orders.

### 5.1 Home
1. Search bar (search foods and shops).
2. **Carousel** at the top: one big card per famous food (big photo + name, e.g. "Atreyapuram Pootharekulu"); swipe sideways for the next one.
3. Below: a **vertical list of products** all the way down. Each row: photo (left), name, town, price (right), and an **Add** button.
4. Tapping **Add** turns it into **− count +** (Zomato style). No need to open a product page.
5. When the cart has items, a sticky bar at the bottom: "2 items · View cart".
6. Orders placed from Home are **assigned by admin to a partner shop** (rotate fairly). The price is the same whichever shop fulfils it.

### 5.2 Shops
1. Filter by town / food at the top (e.g. Atreyapuram Pootharekulu, Tapeswaram Kaja).
2. **Big shop cards** with detailed images: shop photo, food photos, shop name, owner name, town, rating, years in business.
3. Tap a shop → shop page: big photo, short story, then its menu list with the same Add / − count + buttons. Orders from here go to that specific shop.

### 5.3 Cart & checkout
1. Delivery address at top with **Change** button.
2. Items with − count + controls.
3. Bill: item total, delivery fee, grand total.
   - Small delivery fee; **free delivery above a threshold** (e.g. ₹800 — configurable in admin).
   - Payment gateway fee is **baked into product prices**, not shown as a separate charge ("No extra charges").
4. One big button: **Pay ₹___** → Razorpay checkout (UPI QR, UPI apps, cards).
5. Payment confirmed automatically via Razorpay webhook → order confirmation page with order number.

### 5.4 Location (mandatory)
- On address entry, use the **current location (GPS)** by default and show it on a map.
- The customer can move the map pin if ordering for a different address (e.g. parents' house).
- Then they add flat/house number and landmark.
- **No location, no order.**

### 5.5 Account
- Login: phone + OTP.
- Saved addresses.
- **My Orders**: list of orders and live tracking timeline (simplified version of the admin timeline: Placed → Picked up → In transit → Out for delivery → Delivered).
- Rate and review the shop after delivery.

### 5.6 Other pages
- About (the story: famous foods, made where they're famous).
- Contact (WhatsApp number, email).

## 6. Shop owner side

Entry: **"List your shop"** link in the hamburger menu, also at `/seller` so it can be sent directly on WhatsApp.

### 6.1 Registration
1. Phone + OTP.
2. Shop name, owner name, town, which famous food(s) they make, address with map location, shop photos, UPI ID.
3. Add items with their price (the **shop price** — what they want from us).
4. Status = **Pending**. Nothing goes live until **admin approves**.

### 6.2 Dashboard (bottom tabs)
- **Orders** — today's orders: item, quantity, pickup time. Button **"Ready"** when packed, so the rider knows to come.
- **Products** — their items with photos and shop prices. Edit price, add item, toggle **Out of stock**. They see only their own price, never the customer price.
- **Payments** — every pickup payment received from our rider: date, order, amount.
- **Profile** — shop details, photos, address, UPI ID.

## 7. Delivery (automated)

- When an order is paid, the site picks the shop for each item (least busy shop that stocks it), books a Shiprocket courier from the shop's pickup address to the customer, and schedules pickup.
- One parcel per shop. Each shop's pickup address is registered in Shiprocket automatically the first time.
- Tracking updates arrive by webhook and move the order: Courier assigned → Picked up → On the way → Out for delivery → Delivered, with place and time.
- The customer gets a live courier tracking link on their order page.

## 9. Admin panel

Bottom tabs on mobile / sidebar on desktop.

- **Orders** — every order: customer, full address, items, total, status, courier + AWB tracking, each shop's payout. "Book courier" retry if a booking failed.
- **Shops** — pending sign-ups: approve / reject (check photos, call if needed). Pause/unpause a shop (quality issues, festivals). See rating and order count.
- **Products** — manage the Home list and carousel: add a famous food, main photo, **customer price**, drag to reorder, hide if no stock. Shows each shop's price beside it and the **margin**.
- **Payments** — money in (Razorpay) and Route payouts to shops (scheduled / processed / failed / pay manually). Profit for day / week / month.
- **Reports** — time between every step (ordered → picked up → delivered), averages per shop and per courier, to find delays.
- **Settings** — delivery fee, free-delivery threshold, courier box size, auto-ship on/off.

## 10. Pricing model

- Shop sets **shop price** (e.g. ₹350). Admin sets **customer price** (e.g. ₹400–410). Difference = margin.
- Razorpay fee (~2%) is absorbed into the customer price, not charged separately.
- Small delivery fee, free above threshold.
- Shop registration is **free**. (Later idea: paid "featured shop" placement — not now.)
- Shops are paid automatically through **Razorpay Route** (each shop needs a linked account). Shops without one are listed as "pay yourself".

## 11. Notifications (WhatsApp)

- Shop: new order to prepare.
- Customer: order confirmed, picked up, out for delivery, delivered.
- Admin: new order, new shop sign-up.

## 12. Data model (starting point)

`profiles` (id, phone, name, role) · `addresses` (user, lat, lng, flat, landmark, label) · `towns` · `famous_foods` (name, town, photo, customer_price, sort_order, visible) · `shops` (owner, town, details, photos, upi_id, status, rating) · `shop_products` (shop, famous_food, shop_price, in_stock) · `orders` (customer, address snapshot, totals, delivery_fee, payment_status, razorpay ids, assigned_shop, status) · `order_items` · `shipments` (order, shop, AWB, courier, status) · `transfers` (order, shop, amount, status) · `reviews` · `settings`.

## 13. Build phases

1. **Phase 1 — Customer side + payments** ✅ guest checkout, location (GPS / pasted link), Razorpay, tracking page, simple admin.
2. **Phase 1b — Automation** ✅ Shiprocket auto-booking + tracking webhook, Razorpay Route payouts (switch on once accounts are connected).
3. **Phase 2 — Shop owner side:** List your shop sign-up, approval, shop dashboard (Orders to pack, Products & prices, Payouts, Profile), Telugu/English.
4. **Phase 3 — Admin extras:** reports, profit view, analytics.
5. **Phase 4 — Notifications + polish:** WhatsApp/email updates, reviews, SEO, custom domain.
