import { NextResponse } from "next/server";
import { inIndia, parseLatLng, placeNameFrom } from "@/lib/parse-location";

// Short Google Maps links (maps.app.goo.gl/…) hide the coordinates; follow the link to find them.
const ALLOWED = /^(maps\.app\.goo\.gl|goo\.gl|g\.co|maps\.google\.[a-z.]+|www\.google\.[a-z.]+|google\.[a-z.]+|consent\.google\.com)$/i;

export async function POST(req: Request) {
  try {
    return await resolve(req);
  } catch (e) {
    console.error("resolve-location failed", e);
    return NextResponse.json({ error: "Couldn't read a location from that link" }, { status: 422 });
  }
}

async function resolve(req: Request) {
  const body = (await req.json().catch(() => null)) as { url?: string } | null;
  const match = body?.url?.match(/https?:\/\/\S+/);
  if (!match) return NextResponse.json({ error: "No link found" }, { status: 400 });

  let url = match[0];
  for (let hop = 0; hop < 6; hop++) {
    let host: string;
    try {
      host = new URL(url).hostname;
    } catch {
      break;
    }
    if (!ALLOWED.test(host)) break; // only ever fetch Google's own map links
    const found = parseLatLng(url);
    if (found) return NextResponse.json(found);
    const name = placeNameFrom(url);
    if (name) {
      const g = await geocode(name);
      if (g) return NextResponse.json(g);
    }
    const res = await fetch(url, {
      redirect: "manual",
      headers: {
        "User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Mobile Safari/537.36",
        "Accept-Language": "en-IN,en;q=0.9",
      },
    });
    const next = res.headers.get("location");
    if (next) {
      url = new URL(next, url).toString();
      continue;
    }
    // Last resort: the exact-pin marker Google puts in place pages
    const html = (await res.text()).slice(0, 300_000);
    const m = html.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || html.match(/center=(-?\d+\.\d+)%2C(-?\d+\.\d+)/);
    if (m && inIndia(+m[1], +m[2])) return NextResponse.json({ lat: +m[1], lng: +m[2] });
    break;
  }
  const last = parseLatLng(url);
  if (last) return NextResponse.json(last);
  const lastName = placeNameFrom(url);
  if (lastName) {
    const g = await geocode(lastName);
    if (g) return NextResponse.json(g);
  }
  console.warn("resolve-location: no coordinates in", url);
  return NextResponse.json({ error: "Couldn't read a location from that link" }, { status: 422 });
}

/** Free place-name lookup (OpenStreetMap), limited to India. */
async function geocode(name: string): Promise<{ lat: number; lng: number; approx: true } | null> {
  const r = await fetch(
    `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(name)}`,
    { headers: { "User-Agent": "MadeWhereFamous/1.0 (madewherefamous.vercel.app)", "Accept-Language": "en" } },
  );
  if (!r.ok) return null;
  const j = (await r.json()) as { lat: string; lon: string }[];
  if (!j[0]) return null;
  const lat = parseFloat(j[0].lat);
  const lng = parseFloat(j[0].lon);
  return inIndia(lat, lng) ? { lat, lng, approx: true } : null;
}
