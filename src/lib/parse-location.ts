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
  ];
  // plain "lat, lng" only when the whole text is short (never scan web pages for random numbers)
  if (t.length < 120) patterns.push(/(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{1,3}\.\d{3,})/);
  for (const p of patterns) {
    const m = t.match(p);
    if (m) {
      const lat = parseFloat(m[1]);
      const lng = parseFloat(m[2]);
      if (inIndia(lat, lng)) return { lat, lng };
    }
  }
  return null;
}

export function isShortMapsLink(text: string) {
  return /https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/kgs)\/\S+/i.test(text);
}

/** We only deliver in India, so anything outside it is a misread. */
export function inIndia(lat: number, lng: number) {
  return lat > 6 && lat < 37.5 && lng > 68 && lng < 97.5;
}

/** The place name inside a Google Maps link, e.g. ".../place/Atreyapuram,+Andhra+Pradesh/..." or "?q=Ankampalem". */
export function placeNameFrom(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const q = u.searchParams.get("q") || u.searchParams.get("query") || u.searchParams.get("destination");
  const fromPath = u.pathname.match(/\/(?:place|search)\/([^/]+)/)?.[1];
  const raw = q || fromPath;
  if (!raw) return null;
  const name = decodeURIComponent(raw.replace(/\+/g, " ")).trim();
  return name && !/^-?\d+(\.\d+)?\s*,/.test(name) ? name : null;
}
