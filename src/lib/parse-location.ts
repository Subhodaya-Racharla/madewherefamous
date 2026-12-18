// Pulls latitude/longitude out of a Google Maps / WhatsApp location link or plain "lat, lng" text.
export function parseLatLng(text: string): { lat: number; lng: number } | null {
  let t = text;
  try {
    t = decodeURIComponent(text);
  } catch {
    t = text.replace(/%2C/gi, ",").replace(/%20|\+/g, " ");
  }
  const patterns = [
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/, // place pages
    /[?&;]center=(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/, // static map preview inside Google pages
    /[?&](?:q|ll|query|destination|center|daddr)=(?:loc:)?\s*(-?\d+(?:\.\d+)?)\s*,\s*\+?(-?\d+(?:\.\d+)?)/,
    /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /\/(?:search|place|dir)\/\+?(-?\d+(?:\.\d+)?),\s*\+?(-?\d+(?:\.\d+)?)/,
    /(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})/, // plain coordinates anywhere
  ];
  // Google Maps page data stores [zoom, lng, lat]
  const app = t.match(/APP_INITIALIZATION_STATE=\[\[\[[\d.]+,(-?\d+\.\d+),(-?\d+\.\d+)\]/);
  if (app) {
    const lng = parseFloat(app[1]);
    const lat = parseFloat(app[2]);
    if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat, lng };
  }
  for (const p of patterns) {
    const m = t.match(p);
    if (m) {
      const lat = parseFloat(m[1]);
      const lng = parseFloat(m[2]);
      if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0)) return { lat, lng };
    }
  }
  return null;
}

export function isShortMapsLink(text: string) {
  return /https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/kgs)\/\S+/i.test(text);
}
