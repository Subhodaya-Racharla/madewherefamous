export type Town = { id: string; name: string; district?: string | null };

export type Food = {
  id: string;
  slug: string;
  name: string;
  town: string;
  description?: string | null;
  unit: string;
  price: number; // customer price in rupees
  image_url?: string | null;
  in_carousel: boolean;
  sort_order: number;
  available?: boolean; // false = no partner shop stocks it yet
};

export type Shop = {
  id: string;
  slug: string;
  name: string;
  owner_name?: string | null;
  town: string;
  story?: string | null;
  since_year?: number | null;
  image_url?: string | null;
  rating: number;
  food_ids: string[];
};

export type Settings = { delivery_fee: number; free_delivery_above: number };

export type CartItem = {
  key: string; // foodId or foodId:shopId
  foodId: string;
  shopId?: string;
  shopName?: string;
  name: string;
  town: string;
  unit: string;
  price: number;
  qty: number;
};

export type Address = {
  lat: number;
  lng: number;
  map_address: string;
  flat: string;
  area?: string; // street / locality
  city?: string;
  state?: string;
  pincode?: string;
  landmark: string;
  receiver_name: string;
  receiver_phone: string;
};
