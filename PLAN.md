# MadeWhereFamous — Project Plan

> Read this whole file before writing any code. Build one phase at a time. Do not start the next phase until the current one is tested and approved.

## 1. What this is

**MadeWhereFamous** (madewherefamous.com) is a website that sells famous local foods of Andhra Pradesh, bought from the actual shops in the town each food is famous for — e.g. **Atreyapuram Pootharekulu**, **Tapeswaram Kaja**. The promise is authenticity: never copies made elsewhere.

- Shops in each town register (free) and get orders through the site.
- The owner (admin) buys from the shop at the shop's price, sells to the customer at a higher price, and keeps the margin.
- The owner's own riders pick up from shops, send parcels by bus (APSRTC cargo / private travels), and deliver in the destination city. Other cities can be shipped by courier.
- First market: **Hyderabad**. Later: Vizag and other cities.

## 2. Tech stack

- **Next.js** (App Router, TypeScript) on **Vercel**
- **Supabase**: Postgres, Auth (phone OTP), Storage (images only, no video), Row Level Security
- **Razorpay**: online payments only (UPI incl. dynamic QR, cards). **No cash on delivery.**
- **WhatsApp** notifications (via a WhatsApp Business API provider) for riders, shops and customers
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
| Customer | Phone + OTP | Customer site |
| Shop owner | Phone + OTP | Shop dashboard |
| Rider | Phone + OTP | Rider page |
| Admin (owner) | Phone + OTP, admin flag | Admin panel |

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

## 7. Rider side

Riders are people the admin adds and assigns per city/area (more can be hired later).

### 7.1 Rider page (bottom tabs)
- **Assigned** — orders/legs assigned to them, with a WhatsApp notification when assigned.
- **Current job** — step-by-step screen with **one big button per step**. Each tap records **time + GPS location**, and some steps take a photo/receipt number.
- **History / Earnings** — completed jobs (and per-delivery pay, if used later).

### 7.2 Pickup flow
- At pickup the rider **pays the shop by UPI** and logs the amount (shows in shop's Payments and admin Payments).

### 7.3 Delivery
- Each drop has a **Navigate** button that opens Google Maps to the customer's pin.
- Final step: **Delivered** (optional photo).

## 8. Order tracking — custom routes (key feature)

Each order has a **route made of legs**. Admin builds it, and it is fully customizable.

Example route:
1. Leg 1 — Rider A: Atreyapuram shop → Ravulapalem
2. Leg 2 — APSRTC cargo: Ravulapalem → Hyderabad (receipt number + slip photo)
3. Leg 3 — Rider B: Hyderabad bus stand → customer

Rules:
- Admin can **add, remove and reorder legs and steps** for any order.
- Each leg has its own assignee (rider, bus, or courier) and its own steps.
- **Route templates**: save common routes (e.g. "Atreyapuram → Hyderabad") and apply in one tap, then tweak.
- For courier legs (Shiprocket / Delhivery etc.), store the tracking number.
- Standard status steps (customer-visible): Order placed → Rider assigned → Reached shop → Picked up → In transit → Out for delivery → Delivered.
- Every step stores **timestamp, place name, GPS, who did it, and optional photo/receipt**.
- Admin sees the full detailed timeline (e.g. "Picked up, Atreyapuram, 10:15" → "Reached Ravulapalem" → "Handed to APSRTC cargo, receipt #…"). The customer sees a simpler version.

## 9. Admin panel

Bottom tabs on mobile / sidebar on desktop.

- **Orders** — every order: customer, pin, items, total, assigned shop, current status. Assign a shop manually or auto-rotate. Open full timeline.
- **Shops** — pending sign-ups: approve / reject (check photos, call if needed). Pause/unpause a shop (quality issues, festivals). See rating and order count.
- **Products** — manage the Home list and carousel: add a famous food, main photo, **customer price**, drag to reorder, hide if no stock. Shows each shop's price beside it and the **margin**.
- **Payments** — money in (Razorpay payments matched to orders) and money out (rider payments to shops). Profit for day / week / month (after gateway fee, packing, transport).
- **Deliveries** — today's drops grouped by city/area; **route builder** and route templates.
- **Riders** — add riders, set their city/area, see what each is handling.
- **Reports** — time between every step (e.g. ordered → picked up, picked up → on bus), averages per week, per rider and per route, to find delays.
- **Settings** — delivery fee, free-delivery threshold, cities served, WhatsApp templates.

## 10. Pricing model

- Shop sets **shop price** (e.g. ₹350). Admin sets **customer price** (e.g. ₹400–410). Difference = margin.
- Razorpay fee (~2%) is absorbed into the customer price, not charged separately.
- Small delivery fee, free above threshold.
- Shop registration is **free**. (Later idea: paid "featured shop" placement — not now.)
- Shops are paid **at pickup** by the rider via UPI.

## 11. Notifications (WhatsApp)

- Rider: new order/leg assigned.
- Shop: new order to prepare.
- Customer: order confirmed, picked up, out for delivery, delivered.
- Admin: new order, new shop sign-up.

## 12. Data model (starting point)

`profiles` (id, phone, name, role) · `addresses` (user, lat, lng, flat, landmark, label) · `towns` · `famous_foods` (name, town, photo, customer_price, sort_order, visible) · `shops` (owner, town, details, photos, upi_id, status, rating) · `shop_products` (shop, famous_food, shop_price, in_stock) · `orders` (customer, address snapshot, totals, delivery_fee, payment_status, razorpay ids, assigned_shop, status) · `order_items` · `route_templates` · `order_legs` (order, sequence, type rider/bus/courier, assignee, from, to, tracking_no) · `leg_events` (leg, step, timestamp, lat, lng, place, photo_url, note, by_user) · `shop_payouts` (order, shop, amount, paid_by, time) · `riders` (profile, city, area) · `reviews` · `settings`.

## 13. Build phases

1. **Phase 1 — Customer side + payments:** auth (OTP), Home (carousel + list + Add counter), Shops, shop page, Cart, location map, Razorpay checkout + webhook, order confirmation, My Orders (basic). Minimal admin to add foods, shops and prices by hand.
2. **Phase 2 — Shop owner side:** List your shop registration, approval flow, shop dashboard (Orders, Products, Payments, Profile), Telugu/English.
3. **Phase 3 — Admin panel:** Orders, Shops, Products, Payments, Settings, margin view.
4. **Phase 4 — Riders + tracking:** rider page, route builder with legs and templates, step events with time/GPS/photo, customer tracking timeline, Deliveries tab, Reports.
5. **Phase 5 — Notifications + polish:** WhatsApp notifications, reviews, performance, SEO.

Test each phase on a real phone before moving on.
