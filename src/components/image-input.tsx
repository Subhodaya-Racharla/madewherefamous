"use client";
import { useRef, useState } from "react";
import { Camera, ImagePlus, X } from "lucide-react";

const MAX = 1600; // longest side in pixels

// Shrinks big phone photos in the browser before upload (a 5 MB photo becomes ~300 KB).
async function shrink(file: File): Promise<File> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.82));
    return blob ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

export function ImageInput({ current, label = "Photo" }: { current?: string | null; label?: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(current ?? null);
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setBusy(true);
    const small = await shrink(f);
    const dt = new DataTransfer();
    dt.items.add(small);
    if (fileRef.current) fileRef.current.files = dt.files;
    setPreview(URL.createObjectURL(small));
    setRemoved(false);
    setBusy(false);
  }

  return (
    <div className="col-span-2 flex items-center gap-3 rounded-lg border border-dashed border-line bg-cream p-2">
      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-sand">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {preview && !removed && <img src={preview} alt="" className="h-full w-full object-cover" />}
        {(!preview || removed) && <ImagePlus className="absolute inset-0 m-auto text-muted" size={22} />}
      </div>
      <div className="flex flex-1 flex-wrap gap-2 text-xs font-bold">
        <label className="flex cursor-pointer items-center gap-1 rounded-md bg-ink px-2.5 py-1.5 text-cream">
          <Camera size={14} /> {busy ? "Preparing…" : preview && !removed ? `Change ${label.toLowerCase()}` : `Upload ${label.toLowerCase()}`}
          <input ref={fileRef} type="file" name="image_file" accept="image/*" onChange={onPick} className="hidden" />
        </label>
        {preview && !removed && (
          <button
            type="button"
            onClick={() => {
              setRemoved(true);
              if (fileRef.current) fileRef.current.value = "";
            }}
            className="flex items-center gap-1 rounded-md bg-white px-2.5 py-1.5 text-brand"
          >
            <X size={14} /> Remove
          </button>
        )}
      </div>
      <input type="hidden" name="remove_image" value={removed ? "1" : ""} />
    </div>
  );
}
