"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Crosshair, Link2, Loader2, MapPin } from "lucide-react";
import { isShortMapsLink, parseLatLng } from "@/lib/parse-location";
import type { Address } from "@/lib/types";

const LocationMap = dynamic(() => import("./location-map"), {
  ssr: false,
  loading: () => <div className="h-64 w-full animate-pulse bg-sand" />,
});

type Geo = { display: string; area: string; city: string; state: string; pincode: string };

// Free reverse lookup: turns the pin into area, city, state and pincode (customer can edit).
async function reverseGeocode(lat: number, lng: number): Promise<Geo | null> {
  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
      { headers: { "Accept-Language": "en" } },
    );
    const j = await r.json();
    const a = (j.address ?? {}) as Record<string, string>;
    const area = [a.road, a.neighbourhood || a.suburb || a.quarter || a.hamlet].filter(Boolean).join(", ");
    return {
      display: (j.display_name as string) ?? "",
      area,
      city: a.city || a.town || a.village || a.city_district || a.county || a.state_district || "",
      state: a.state || "",
      pincode: (a.postcode || "").replace(/\D/g, "").slice(0, 6),
    };
  } catch {
    return null;
  }
}

export function LocationPicker({ initial, onSave }: { initial: Address | null; onSave: (a: Address) => void }) {
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(initial ? { lat: initial.lat, lng: initial.lng } : null);
  const [mapAddress, setMapAddress] = useState(initial?.map_address ?? "");
  const [flat, setFlat] = useState(initial?.flat ?? "");
  const [landmark, setLandmark] = useState(initial?.landmark ?? "");
  const [area, setArea] = useState(initial?.area ?? "");
  const [city, setCity] = useState(initial?.city ?? "");
  const [stateName, setStateName] = useState(initial?.state ?? "");
  const [pincode, setPincode] = useState(initial?.pincode ?? "");
  const [name, setName] = useState(initial?.receiver_name ?? "");
  const [phone, setPhone] = useState(initial?.receiver_phone ?? "");
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");

  async function move(lat: number, lng: number) {
    setPos({ lat, lng });
    setMapAddress("Finding address…");
    const g = await reverseGeocode(lat, lng);
    setMapAddress(g?.display ?? "");
    if (g) {
      setArea(g.area);
      setCity(g.city);
      setStateName(g.state);
      setPincode(g.pincode);
    }
  }

  function useCurrent() {
    setError("");
    if (!navigator.geolocation) {
      setError("Your browser can't share location. Please try another browser.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setLocating(false);
        move(p.coords.latitude, p.coords.longitude);
      },
      () => {
        setLocating(false);
        setError("Location permission is needed to deliver. Please allow location and try again.");
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  const [link, setLink] = useState("");
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkMsg, setLinkMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const BAD = "Couldn't read that link. In Google Maps, tap Share → Copy link, and paste that here.";

  async function applyLink(text: string) {
    setError("");
    setLinkMsg(null);
    const direct = parseLatLng(text);
    if (direct) {
      setLink("");
      setLinkMsg({ ok: true, text: "Pin moved to that location. Check it on the map." });
      return move(direct.lat, direct.lng);
    }
    if (isShortMapsLink(text) || /https?:\/\//.test(text)) {
      setLinkBusy(true);
      try {
        const r = await fetch("/api/resolve-location", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url: text }),
        });
        const j = await r.json().catch(() => ({}));
        if (r.ok && typeof j.lat === "number") {
          setLink("");
          setLinkMsg({
            ok: true,
            text: j.approx
              ? "Pin moved to that village/area. Drag it to the exact house."
              : "Pin moved to that location. Check it on the map.",
          });
          await move(j.lat, j.lng);
        } else setLinkMsg({ ok: false, text: BAD });
      } catch {
        setLinkMsg({ ok: false, text: "No internet? Couldn't check that link. Try again." });
      } finally {
        setLinkBusy(false);
      }
      return;
    }
    setLinkMsg({ ok: false, text: "That doesn't look like a location link. Paste a Google Maps link." });
  }

  const linkBox = (
    <div className="rounded-2xl border border-line bg-white p-3">
      <p className="mb-2 flex items-center gap-1.5 text-sm font-bold">
        <Link2 size={16} className="text-brand" /> Ordering for family? Paste their location link
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (link.trim()) applyLink(link.trim());
        }}
        className="flex gap-2"
      >
        <input
          value={link}
          onChange={(e) => setLink(e.target.value)}
          onPaste={(e) => {
            const t = e.clipboardData.getData("text");
            if (t) setTimeout(() => applyLink(t.trim()), 0);
          }}
          placeholder="maps.google.com/… or WhatsApp location"
          className="min-w-0 flex-1 rounded-xl border border-line px-3 py-2.5 text-sm outline-none focus:border-brand"
        />
        <button disabled={linkBusy || !link.trim()} className="rounded-xl bg-ink px-4 text-sm font-bold text-cream disabled:opacity-40">
          {linkBusy ? <Loader2 className="animate-spin" size={16} /> : "Use"}
        </button>
      </form>
      {linkBusy && <p className="mt-2 text-xs text-muted">Reading the link…</p>}
      {linkMsg && <p className={`mt-2 text-xs font-semibold ${linkMsg.ok ? "text-leaf" : "text-brand-dark"}`}>{linkMsg.text}</p>}
    </div>
  );

  const phoneOk = /^[6-9]\d{9}$/.test(phone.replace(/\D/g, "").slice(-10));
  const pinOk = /^[1-9]\d{5}$/.test(pincode);
  const canSave = pos && flat.trim() && area.trim() && city.trim() && stateName.trim() && pinOk && name.trim() && phoneOk;

  return (
    <div className="space-y-4">
      {!pos ? (
        <button
          onClick={useCurrent}
          disabled={locating}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand py-4 font-bold text-white shadow-lg shadow-brand/20 disabled:opacity-70"
        >
          {locating ? <Loader2 className="animate-spin" size={20} /> : <Crosshair size={20} />}
          {locating ? "Finding you…" : "Use my current location"}
        </button>
      ) : null}
      {!pos && linkBox}
      {pos && (
        <>
          <div className="overflow-hidden rounded-2xl border border-line">
            <LocationMap lat={pos.lat} lng={pos.lng} onMove={move} />
            <div className="flex items-start gap-2 bg-white p-3 text-[13px]">
              <MapPin size={16} className="mt-0.5 shrink-0 text-brand" />
              <span className="text-muted">{mapAddress || "Pin set"}</span>
            </div>
          </div>
          <p className="text-xs text-muted">Not quite right? Drag the pin or tap the map.</p>
          <button onClick={useCurrent} className="flex items-center gap-1.5 text-sm font-bold text-brand">
            <Crosshair size={16} /> Use my current location
          </button>
          {linkBox}
          <div className="grid gap-3">
            <Field label="House / flat no., building *" value={flat} onChange={setFlat} placeholder="e.g. Flat 302, Sai Residency" />
            <Field label="Street / area *" value={area} onChange={setArea} placeholder="e.g. Road No. 12, Banjara Hills" />
            <Field label="Landmark" value={landmark} onChange={setLandmark} placeholder="e.g. Near Ratnadeep" />
            <div className="grid grid-cols-2 gap-3">
              <Field label="City / village *" value={city} onChange={setCity} />
              <Field
                label="Pincode *"
                value={pincode}
                onChange={(v) => setPincode(v.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                placeholder="6 digits"
              />
            </div>
            <Field label="State *" value={stateName} onChange={setStateName} placeholder="e.g. Telangana" />
            {pincode.length > 0 && !pinOk && <p className="-mt-1 text-xs text-brand-dark">Pincode should be 6 digits.</p>}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Receiver name *" value={name} onChange={setName} />
              <Field label="Phone *" value={phone} onChange={setPhone} inputMode="tel" placeholder="10 digits" />
            </div>
          </div>
          <button
            disabled={!canSave}
            onClick={() =>
              canSave &&
              onSave({
                lat: pos.lat,
                lng: pos.lng,
                map_address: mapAddress,
                flat: flat.trim(),
                area: area.trim(),
                city: city.trim(),
                state: stateName.trim(),
                pincode,
                landmark: landmark.trim(),
                receiver_name: name.trim(),
                receiver_phone: phone.replace(/\D/g, "").slice(-10),
              })
            }
            className="w-full rounded-2xl bg-ink py-3.5 font-bold text-cream disabled:opacity-40"
          >
            Save address
          </button>
        </>
      )}
      {error && <p className="rounded-xl bg-brand/10 p-3 text-sm text-brand-dark">{error}</p>}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  inputMode?: "tel" | "numeric";
}) {
  return (
    <label className="block">
      <span className="text-xs font-bold text-muted">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        inputMode={inputMode}
        className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-[15px] outline-none focus:border-brand"
      />
    </label>
  );
}
