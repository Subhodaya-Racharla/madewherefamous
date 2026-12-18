// Shiprocket courier API. Switched on when SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD are set in Vercel
// (create an "API user" in Shiprocket → Settings → API → Configure).
const BASE = "https://apiv2.shiprocket.in/v1/external";

export const isShiprocketConfigured = () => Boolean(process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD);

let cached: { token: string; at: number } | null = null;

async function token() {
  if (cached && Date.now() - cached.at < 20 * 60 * 60 * 1000) return cached.token; // tokens last 24h
  const r = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: process.env.SHIPROCKET_EMAIL, password: process.env.SHIPROCKET_PASSWORD }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.token) throw new Error("Shiprocket login failed. Check the API user email/password in Vercel.");
  cached = { token: j.token, at: Date.now() };
  return j.token as string;
}

async function call<T = Record<string, unknown>>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const r = await fetch(`${BASE}${path}`, {
    method: init.method ?? (init.body ? "POST" : "GET"),
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${await token()}` },
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg =
      (j as { message?: string }).message ||
      Object.values((j as { errors?: Record<string, string[]> }).errors ?? {}).flat().join("; ") ||
      `HTTP ${r.status}`;
    throw new Error(`Shiprocket ${path}: ${msg}`);
  }
  return j as T;
}

export type PickupInput = {
  nickname: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
};

/** Registers a shop as a pickup address. Shiprocket may ask to verify the shop's phone once by OTP. */
export function addPickup(p: PickupInput) {
  return call("/settings/company/addpickup", {
    body: {
      pickup_location: p.nickname,
      name: p.name,
      email: p.email,
      phone: p.phone,
      address: p.address,
      address_2: "",
      city: p.city,
      state: p.state,
      country: "India",
      pin_code: p.pincode,
    },
  });
}

export type OrderInput = {
  orderId: string;
  orderDate: Date;
  pickupNickname: string;
  customer: { name: string; phone: string; email: string; address: string; address2: string; city: string; state: string; pincode: string };
  items: { name: string; sku: string; units: number; price: number }[];
  subTotal: number;
  box: { length: number; breadth: number; height: number; weightKg: number };
};

export async function createShipment(o: OrderInput) {
  const [first, ...rest] = o.customer.name.trim().split(/\s+/);
  const d = o.orderDate;
  const pad = (n: number) => String(n).padStart(2, "0");
  const created = await call<{ order_id: number; shipment_id: number; status?: string }>("/orders/create/adhoc", {
    body: {
      order_id: o.orderId,
      order_date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`,
      pickup_location: o.pickupNickname,
      billing_customer_name: first || o.customer.name,
      billing_last_name: rest.join(" ") || ".",
      billing_address: o.customer.address,
      billing_address_2: o.customer.address2,
      billing_city: o.customer.city,
      billing_pincode: o.customer.pincode,
      billing_state: o.customer.state,
      billing_country: "India",
      billing_email: o.customer.email,
      billing_phone: o.customer.phone,
      shipping_is_billing: true,
      order_items: o.items.map((i) => ({
        name: i.name,
        sku: i.sku,
        units: i.units,
        selling_price: i.price,
        discount: "",
        tax: "",
        hsn: "",
      })),
      payment_method: "Prepaid",
      sub_total: o.subTotal,
      length: o.box.length,
      breadth: o.box.breadth,
      height: o.box.height,
      weight: o.box.weightKg,
    },
  });
  return { srOrderId: String(created.order_id), shipmentId: String(created.shipment_id) };
}

/** Lets Shiprocket pick the recommended courier and returns the AWB (tracking number). */
export async function assignAwb(shipmentId: string) {
  const j = await call<{ awb_assign_status?: number; response?: { data?: { awb_code?: string; courier_name?: string } }; message?: string }>(
    "/courier/assign/awb",
    { body: { shipment_id: shipmentId } },
  );
  const awb = j.response?.data?.awb_code;
  if (!awb) throw new Error(`Shiprocket couldn't assign a courier: ${j.message ?? "no courier available"}`);
  return { awb, courier: j.response?.data?.courier_name ?? "" };
}

export function requestPickup(shipmentId: string) {
  return call("/courier/generate/pickup", { body: { shipment_id: [shipmentId] } });
}

export const trackingUrl = (awb: string) => `https://shiprocket.co/tracking/${awb}`;

/** Turns Shiprocket's status text into our order steps. */
export function mapCourierStatus(text: string): string | null {
  const s = text.toUpperCase();
  if (/DELIVERED/.test(s) && !/UNDELIVERED|NOT DELIVERED|RTO/.test(s)) return "delivered";
  if (/OUT FOR DELIVERY/.test(s)) return "out_for_delivery";
  if (/RTO|CANCEL|LOST|DAMAGED|UNDELIVERED/.test(s)) return "failed";
  if (/IN TRANSIT|SHIPPED|REACHED|DESTINATION|HUB/.test(s)) return "in_transit";
  if (/PICKED UP|PICKUP COMPLETE/.test(s)) return "picked_up";
  return null;
}
