"use client";

import { useState } from "react";
import Image from "next/image";
import { ImagePlus, Loader2, X } from "lucide-react";
import { ApiError, uploadFile, type Upload } from "@/lib/api";

const MAX_SIZE = 5 * 1024 * 1024;

/** Photos for a quote request or posted need: each one uploads as soon as it is chosen. */
export function PhotoPicker({ photos, onChange, max, hint }: { photos: Upload[]; onChange: (next: Upload[]) => void; max: number; hint?: string }) {
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState("");

  async function add(files: FileList | null) {
    const list = Array.from(files ?? []).slice(0, max - photos.length - uploading);
    setError("");
    let next = photos;
    for (const file of list) {
      if (!file.type.startsWith("image/")) {
        setError(`${file.name} is not a photo.`);
        continue;
      }
      if (file.size > MAX_SIZE) {
        setError(`${file.name} is bigger than 5 MB.`);
        continue;
      }
      setUploading((n) => n + 1);
      try {
        next = [...next, await uploadFile(file)];
        onChange(next);
      } catch (e) {
        setError(e instanceof ApiError ? e.message : `Could not upload ${file.name}. Please try again.`);
      } finally {
        setUploading((n) => n - 1);
      }
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {photos.map((p) => (
          <span key={p.key} className="relative size-20 overflow-hidden rounded-xl border-2 border-line bg-mint">
            <Image src={p.url} alt="" fill sizes="80px" unoptimized className="object-cover" />
            <button
              type="button"
              onClick={() => onChange(photos.filter((x) => x.key !== p.key))}
              aria-label="Remove photo"
              className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-white/90 text-ink shadow hover:text-red-700"
            >
              <X className="size-3.5" />
            </button>
          </span>
        ))}
        {Array.from({ length: uploading }, (_, i) => (
          <span key={`up-${i}`} className="grid size-20 place-items-center rounded-xl border-2 border-line bg-gray-50" role="status">
            <Loader2 className="size-5 animate-spin text-primary" aria-label="Uploading" />
          </span>
        ))}
        {photos.length + uploading < max && (
          <label className="grid size-20 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-primary/40 text-center text-[12px] font-semibold text-primary hover:bg-mint">
            <span>
              <ImagePlus className="mx-auto size-5" /> Add photo
            </span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              className="sr-only"
              onChange={(e) => {
                void add(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        )}
      </div>
      <p className="mt-1 text-[12px] text-ink/70">{hint ?? `Up to ${max} photos, JPG, PNG or WebP, 5 MB each.`}</p>
      {error && <p className="mt-1 text-[13px] font-semibold text-red-700">{error}</p>}
    </div>
  );
}
