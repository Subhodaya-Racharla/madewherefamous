import { NextResponse } from "next/server";
import { parseLatLng } from "@/lib/parse-location";

// Short Google Maps links (maps.app.goo.gl/…) hide the coordinates; follow the link to find them.
const ALLOWED = /^(maps\.app\.goo\.gl|goo\.gl|g\.co|maps\.google\.[a-z.]+|www\.google\.[a-z.]+|google\.[a-z.]+|consent\.google\.com)$/i;

export async function POST(req: Request) {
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
    const res = await fetch(url, { redirect: "manual", headers: { "User-Agent": "Mozilla/5.0" } });
    const next = res.headers.get("location");
    if (next) {
      url = new URL(next, url).toString();
      continue;
    }
    const html = await res.text();
    const inPage = parseLatLng(html.slice(0, 200_000));
    if (inPage) return NextResponse.json(inPage);
    break;
  }
  const last = parseLatLng(url);
  if (last) return NextResponse.json(last);
  return NextResponse.json({ error: "Couldn't read a location from that link" }, { status: 422 });
}
