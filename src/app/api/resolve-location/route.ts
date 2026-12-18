import { NextResponse } from "next/server";
import { parseLatLng } from "@/lib/parse-location";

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
    const html = await res.text();
    const inPage = parseLatLng(html.slice(0, 200_000));
    if (inPage) return NextResponse.json(inPage);
    break;
  }
  const last = parseLatLng(url);
  if (last) return NextResponse.json(last);
  console.warn("resolve-location: no coordinates in", url);
  return NextResponse.json({ error: "Couldn't read a location from that link" }, { status: 422 });
}
