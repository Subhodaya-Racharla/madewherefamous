export const STATUS_STEPS = [
  { key: "placed", label: "Order placed" },
  { key: "rider_assigned", label: "Rider assigned" },
  { key: "picked_up", label: "Picked up from shop" },
  { key: "in_transit", label: "On the way to your city" },
  { key: "out_for_delivery", label: "Out for delivery" },
  { key: "delivered", label: "Delivered" },
] as const;

export const STATUS_LABEL: Record<string, string> = {
  awaiting_payment: "Awaiting payment",
  placed: "Order placed",
  rider_assigned: "Rider assigned",
  reached_shop: "Rider at shop",
  picked_up: "Picked up",
  in_transit: "In transit",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

// reached_shop is shown to customers as part of "Rider assigned"
export function stepIndex(status: string) {
  const s = status === "reached_shop" ? "rider_assigned" : status;
  return STATUS_STEPS.findIndex((x) => x.key === s);
}
